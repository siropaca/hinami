"""Rescore saved OCR text with a tolerant registration-number rule and check digits."""
import re, sys, unicodedata, pathlib
exp = {"ramen": ("1234567890123", "0312345678"), "cafe": ("9876543210987", "0355551234"), "chain": ("4567890123456", "0762223344")}
def find_reg(t):
    t = unicodedata.normalize("NFKC", t)
    m = re.search(r"登録番号[^0-9A-Z]{0,3}[T7]?\s*([0-9][0-9\s-]{12,16})", t)
    if m:
        d = re.sub(r"\D", "", m.group(1))[:13]
        return d
    m = re.search(r"T\s*([0-9]{13})", t)
    return m.group(1) if m else None
def find_phone(t):
    t = unicodedata.normalize("NFKC", t)
    out = []
    for m in re.finditer(r"(?:TEL|Tel|電話|☎)?[:：\s]*([0-9]{2,5}[-()\s]{0,2}[0-9]{1,4}[-()\s]{0,2}[0-9]{3,4})", t):
        d = re.sub(r"\D", "", m.group(1))
        if 10 <= len(d) <= 11:
            out.append(d)
    return out
tot = {"reg": 0, "phone": 0, "phone_fuzzy": 0, "n": 0}
for f in sorted(pathlib.Path("out").glob("*-text.txt")) + sorted(pathlib.Path("out").glob("*-document.txt")):
    rid = f.name.split("-")[0]
    t = f.read_text()
    reg, ph = exp[rid]
    r = find_reg(t)
    phones = find_phone(t)
    ok_ph = ph in phones
    fuzzy = any(len(p) >= 10 and sum(a != b for a, b in zip(p[-10:], ph[-10:])) <= 1 for p in phones)
    tot["n"] += 1; tot["reg"] += r == reg; tot["phone"] += ok_ph; tot["phone_fuzzy"] += fuzzy
    print(f.name, "reg", "ok" if r == reg else r, "phone", "ok" if ok_ph else ("fuzzy" if fuzzy else phones))
print(tot)
