"""Extrai os emojis de reacao direto do APK do Telegram Android.

O Telegram guarda os emojis em `assets/emoji.pack` (formato EPK3, 3606 emojis
64x64). Aqui o pacote e lido, os emojis escolhidos sao decodificados e salvos em
PNG dentro de assets/reactions, para o app usar a mesma imagem em qualquer
aparelho em vez de depender da fonte de emoji do sistema.

Uso:  python tools/extrair_emojis.py [caminho/para/tg.apk]
Sem o APK, baixa de https://telegram.org/dl/android/apk (~94 MB).
"""
import io
import os
import struct
import sys
import urllib.request
import zipfile

import numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
APK = sys.argv[1] if len(sys.argv) > 1 else os.path.join(AQUI, "apk", "tg.apk")
SAIDA = os.path.join(AQUI, "..", "assets", "reactions")
URL = "https://telegram.org/dl/android/apk"
NONE = 65535

# chave = pagina * 4096 + indice na tabela EmojiData do Telegram
EMOJIS = {
    "thumb": 160, "heart": 24577, "fire": 4288, "party": 20633, "grin": 3,
    "smile_hearts": 18, "heart_eyes": 17, "scream": 61, "exploding": 56,
    "money_mouth": 105, "moneybag": 20534, "rocket": 16434, "hundred": 24659,
    "raised": 147, "check": 24684, "muscle": 346, "clap": 153,
}


def decodificador(dados):
    """Leitor minimo do EPK3 (formato documentado em TMessagesProj/emoji/FORMAT.md)."""
    import collections
    import zlib

    magic, versao, tam, larg, alt, n, ne, tam_arq, _ = struct.unpack_from("<4sHHIIIIII", dados)
    assert magic == b"EPK3" and versao in (2, 3) and tam == 20

    def u16(off):
        return struct.unpack_from("<H", dados, off)[0]

    entradas = [struct.unpack_from("<HHIHHHHBBBB", dados, 32 + i * 20) for i in range(n)]
    cache = collections.OrderedDict()

    def transformar(a, t):
        if t & 4:
            a = a.swapaxes(0, 1)
        if t & 2:
            a = a[::-1]
        if t & 1:
            a = a[:, ::-1]
        return a

    def tam_paleta(e):
        if e[9] & 128:
            return 2 + u16(e[2])
        q = e[6] * (e[9] & 127)
        return (q * 7 + 7) // 8 if e[10] & 1 else q

    def blob(i):
        e = entradas[i]
        return dados[e[2]:e[2] + e[3]]

    def indices(i):
        e = entradas[i]
        pais = [p for p in e[4:6] if p != NONE]
        mapas = [transformar(indices(p), (e[10] >> (1 + j * 3)) & 7) for j, p in enumerate(pais)]
        if e[7] == 4:
            return mapas[0].copy()
        tamanhos = [entradas[p][6] for p in pais]
        total = sum(tamanhos)
        b = blob(i)[tam_paleta(e):]
        corte = 32
        if e[8] in (5, 6):
            corte = b[0]
            b = b[1:]
        if e[7] == 0:
            dz = zlib.decompressobj(-15)
            cru = dz.decompress(b)
            lut = np.frombuffer(cru[:total], np.uint8)
            arr = np.frombuffer(cru[total:], np.uint8).reshape(64, 64).copy()
        else:
            lut = np.frombuffer(b[:total], np.uint8)
            arr = np.array(Image.open(io.BytesIO(webp(b[total:]))).convert("L"))
        if pais:
            if e[8] in (3, 5, 6):
                eixo = 0 if e[8] == 6 else 1
                regiao = np.indices((64, 64))[eixo] < corte
                previsto = np.where(regiao, lut[:tamanhos[0]][mapas[0]], lut[tamanhos[0]:][mapas[1]])
            else:
                previsto = lut[mapas[0]]
            arr = arr ^ previsto if e[8] == 1 else arr + previsto
        return arr

    def webp(b):
        return (b"RIFF" + struct.pack("<I", 12 + len(b) + (len(b) & 1)) + b"WEBPVP8L"
                + struct.pack("<I", len(b)) + b + (b"\0" if len(b) & 1 else b""))

    def decodifica(i):
        e = entradas[i]
        if e[7] in (2, 3):
            b = blob(i)
            if e[7] == 2:
                b = webp(b)
            return np.array(Image.open(io.BytesIO(b)).convert("RGBA"))
        idx = indices(i)
        n_cores, canais = e[6], e[9] & 127
        if canais == 0:
            paleta = np.arange(256, dtype=np.uint8)[:, None].repeat(4, axis=1)
            paleta[:, 3] = 255
        else:
            b = dados[e[2]:e[2] + tam_paleta(e)]
            if e[9] & 128:
                b = zlib.decompressobj(-15).decompress(b[2:])
            if e[10] & 1:
                vals = []
                for j in range(n_cores * canais):
                    bit = j * 7
                    pos, desloc = bit >> 3, bit & 7
                    v = b[pos] >> desloc
                    if desloc > 1:
                        v |= b[pos + 1] << (8 - desloc)
                    v &= 127
                    vals.append((v << 1) | (v >> 6))
                a = np.array(vals, np.uint8).reshape(n_cores, canais)
            else:
                a = np.frombuffer(b, np.uint8).reshape(n_cores, canais)
            paleta = np.full((n_cores, 4), 255, np.uint8)
            if canais == 1:
                paleta[:, :3] = a
            else:
                paleta[:, :canais] = a
        return paleta[idx]

    def emoji(i):
        saida = decodifica(i)
        mascara = entradas[i][1]
        if mascara != NONE:
            j = next(j for j in range(ne, n) if entradas[j][0] == mascara)
            alpha = decodifica(j)[:, :, 0]
            saida[:, :, 3] = ((saida[:, :, 3].astype(np.uint16) * alpha + 127) // 255).astype(np.uint8)
        return saida

    return [e[0] for e in entradas[:ne]], emoji


def main():
    if not os.path.exists(APK):
        os.makedirs(os.path.dirname(APK), exist_ok=True)
        print("baixando", URL)
        urllib.request.urlretrieve(URL, APK)
    with zipfile.ZipFile(APK) as z:
        dados = z.read("assets/emoji.pack")
    chaves, emoji = decodificador(dados)
    os.makedirs(SAIDA, exist_ok=True)
    for nome, chave in EMOJIS.items():
        i = chaves.index(chave)
        img = Image.fromarray(emoji(i), "RGBA")
        img = img.crop(img.getbbox())
        lado = max(img.size)
        tela = Image.new("RGBA", (lado, lado), (0, 0, 0, 0))
        tela.paste(img, ((lado - img.width) // 2, (lado - img.height) // 2))
        tela.save(os.path.join(SAIDA, nome + ".png"), optimize=True)
        print(nome, chave, tela.size)
    print("salvos em", os.path.abspath(SAIDA))


if __name__ == "__main__":
    main()
