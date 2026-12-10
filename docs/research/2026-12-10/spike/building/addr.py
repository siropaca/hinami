"""Parse Japanese shop address strings into (town, block numbers, building name, floor, room).

Handles the forms seen in Overture (Meta, Foursquare, AllThePlaces, Uberall), FSQ OS Places and the
MHLW food business permit list:
  "東京都渋谷区恵比寿南１丁目５−２"            -> town 恵比寿南, nums [1, 5, 2]
  "恵比寿南1-14-15ラレンヌ恵比寿3F"           -> building ラレンヌ恵比寿, floor 3
  "Ebisuminami, 2 Chome−3−13 Yamanen Bldg., 1階" -> town Ebisuminami, building Yamanen Bldg., floor 1
  "1 Chome-1-1-3 Ebisuminami"                -> town Ebisuminami, nums [1, 1, 1], room 3
  "Ebisu, 1 Chome−8−14 B1"                   -> floor -1
"""
import re
import unicodedata

DASHES = re.compile(r"[‐‑‒–—―−ｰ－﹣～〜~]")
KANJI_DIGIT = {"〇": 0, "零": 0, "一": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9}
KANJI_NUM_RE = re.compile(r"([一二三四五六七八九十〇]+)(?=丁目|番|号)")
PREF_RE = re.compile(r"^(東京都|北海道|京都府|大阪府|[^\d\s]{2,3}県)")
CITY_RE = re.compile(r"^([^\d\s,]{1,5}?市)?([^\d\s,]{1,4}?区)?")
POSTCODE_RE = re.compile(r"^(〒\s*)?\d{3}-\d{4}\s*")

# Floor tokens. Basement first so "B1F" is not read as floor 1.
BASEMENT_RE = re.compile(
    r"(?:地下\s*(\d{1,2})\s*(?:階|F|FL)?|(?<![A-Za-z])B\s*(\d{1,2})\s*(?:階|F|FL|ｆ)?(?![\d]))", re.IGNORECASE
)
FLOOR_RE = re.compile(
    r"(?:(?<!\d)(\d{1,2})\s*(?:階|F(?:L|loor)?\b|F(?=[^a-zA-Z])|F$)|(\d{1,2})(?:st|nd|rd|th)\s*(?:floor|fl)\b|"
    r"floor\s*(\d{1,2})\b)",
    re.IGNORECASE,
)
MULTI_FLOOR_RE = re.compile(r"(?<!\d)(\d{1,2})\s*[・,、&]\s*(?:\d{1,2}\s*)?(?:階|F\b)", re.IGNORECASE)
RANGE_RE = re.compile(r"(?<![\dA-Za-z])(B?)\s*(\d{1,2})\s*F?\s*-\s*B?\s*\d{1,2}\s*(?:階|F\b|F(?=[^a-zA-Z])|F$)", re.IGNORECASE)
GROUND_RE = re.compile(r"(地上|1階建|屋上|中\s*2\s*階|M2F|ground floor)", re.IGNORECASE)
ROOM_RE = re.compile(r"(?:(\d{3,4})\s*号室|#\s*(\d{3,4})|(?<![\d.-])(\d{3,4})(?![\d]))")
LATIN_WORD_RE = re.compile(r"^[A-Za-z][A-Za-z'\-]*$")
NOISE_WORDS = {
    "tokyo", "japan", "shibuya", "shibuya-ku", "shibuya city", "shinjuku", "shinjuku-ku", "shinjuku city",
    "minato", "minato-ku", "minato city", "suginami", "suginami-ku", "suginami city", "yokohama",
    "aoba", "aoba-ku", "kanagawa", "city", "ku", "jp", "東京都", "日本", "japan.", "tokyo-to", "東京",
}
SEP_CHARS = "丁目番地号の-"


def kanji_to_int(s: str) -> int:
    """Convert a small kanji numeral (up to 99) to int."""
    if "十" in s:
        a, _, b = s.partition("十")
        return (KANJI_DIGIT.get(a, 1) if a else 1) * 10 + (KANJI_DIGIT.get(b, 0) if b else 0)
    n = 0
    for c in s:
        n = n * 10 + KANJI_DIGIT.get(c, 0)
    return n


def normalize(s: str) -> str:
    """NFKC, unify dashes and spaces, and turn kanji block numerals into digits."""
    s = unicodedata.normalize("NFKC", s or "")
    s = "".join(c for c in s if unicodedata.category(c) != "Cf")
    s = DASHES.sub("-", s)
    s = re.sub(r"(?<=\d)\s*ー\s*(?=\d)", "-", s)
    s = KANJI_NUM_RE.sub(lambda m: str(kanji_to_int(m.group(1))), s)
    s = re.sub(r"[　\xa0\t]+", " ", s)
    return s.strip()


def read_floor(text: str) -> tuple[int | None, str]:
    """Return (floor, how) from text; basement floors are negative. how: explicit / room / ''."""
    m = RANGE_RE.search(text)
    if m:  # "1-4F", "4~5F", "B1-1F": the first floor of the range
        n = int(m.group(2))
        return (-n if m.group(1) else n), "explicit"
    m = BASEMENT_RE.search(text)
    if m:
        return -int(m.group(1) or m.group(2)), "explicit"
    m = FLOOR_RE.search(text) or MULTI_FLOOR_RE.search(text)
    if m:
        v = next(g for g in m.groups() if g)
        n = int(v)
        if 0 < n <= 80:
            return n, "explicit"
    if GROUND_RE.search(text):
        return 1, "explicit"
    m = ROOM_RE.search(text)
    if m:
        v = next(g for g in m.groups() if g)
        n = int(v)
        fl = n // 100
        if 1 <= fl <= 60 and n % 100 != 0:
            return fl, "room"
    return None, ""


def strip_tokens(text: str) -> str:
    """Remove floor, room and punctuation tokens, leaving a candidate building name."""
    t = RANGE_RE.sub(" ", text)
    t = BASEMENT_RE.sub(" ", t)
    t = MULTI_FLOOR_RE.sub(" ", t)
    t = FLOOR_RE.sub(" ", t)
    t = re.sub(r"(?<![A-Za-z])B\s*\d{1,2}\s*-\s*\d{1,4}", " ", t)
    t = ROOM_RE.sub(" ", t)
    t = re.sub(r"\S*\d+\s*丁目|\d+\s*(?:番地|番|号)(?!館)", " ", t)
    t = re.sub(r"\d+\s*-\s*\d+\s*(?:階|F)", " ", t, flags=re.IGNORECASE)
    t = re.sub(r"[()（）\[\]【】「」,、。・/&:;：#\-\s]+", " ", t)
    words = [w for w in t.split() if w.lower().strip(".") not in NOISE_WORDS]
    t = " ".join(words).strip(" .")
    # A building name needs at least 2 letters / kana / kanji (not only digits or a single letter).
    letters = sum(1 for c in t if c.isalpha())
    return t if letters >= 2 else ""


ADMIN_RE = re.compile(
    r"(東京都|神奈川県|北海道|京都府|大阪府|[一-龥]{2,3}県|[一-龥]{1,3}市(?=[一-龥ぁ-んァ-ヶ])|[一-龥]{1,3}区(?=[一-龥ぁ-んァ-ヶ\s]))"
)
LATIN_ADMIN_RE = re.compile(
    r"\b(?:(?:Shibuya|Shinjuku|Minato|Suginami|Aoba|Chuo|Chiyoda|Meguro|Yokohama)(?:[- ](?:ku|shi|City|Ward))?|Tokyo(?:-to)?|Japan|Kanagawa)\b,?",
    re.IGNORECASE,
)
TOWN = r"(?P<town>[^\d\s,、()（）]{0,12}?)"
PATTERNS = [
    # FSQ reversed: "25-5 道玄坂2丁目", "6-6 歌舞伎町1"
    ("ja_rev", re.compile(r"^(?P<b>\d{1,4})-(?P<g>\d{1,4})\s+(?P<town>[^\d\s,]{1,10}?)\s*(?P<c>\d{1,2})\s*(?:丁目)?(?=\s|$|,)")),
    # "恵比寿南1丁目14-15", "恵比寿南1丁目14番15号", "歌舞伎町 1丁目"
    ("ja_chome", re.compile(TOWN + r"\s*(?P<c>\d{1,2})\s*丁目\s*[-の]?\s*(?:(?P<b>\d{1,4})\s*(?:番地|番|-|の)?\s*(?:(?P<g>\d{1,4})(?!\s*(?:階|F|f|号館))\s*号?)?)?(?:\s*-\s*(?P<r>\d{1,4}))?")),
    # English reversed: "4-7 Ebisuminami 1-Chome"
    ("en_rev", re.compile(r"(?P<b>\d{1,4})-(?P<g>\d{1,4})\s+(?P<town>[A-Za-z]+)\s+(?P<c>\d{1,2})\s*-?\s*Chome", re.IGNORECASE)),
    # English: "1 Chome-1-1-3", "Ebisuminami, 2 Chome-3-13", "1-chome-20 Dogenzaka"
    ("en_chome", re.compile(r"(?P<c>\d{1,2})\s*-?\s*Chome\s*-?\s*(?P<b>\d{1,4})?\s*-?\s*(?P<g>\d{1,4})?(?:\s*-\s*(?P<r>\d{1,4}))?", re.IGNORECASE)),
    # "1 6 1 Higashishinbashi"
    ("en_space", re.compile(r"^(?P<c>\d{1,2}) (?P<b>\d{1,4}) (?P<g>\d{1,4}) (?P<town>[A-Za-z]+)$")),
    # "新橋3 11-5 新橋共同ビル"
    ("ja_space", re.compile(r"(?P<town>[^\d\s,]{1,10}?)(?P<c>\d{1,2})\s+(?P<b>\d{1,4})-(?P<g>\d{1,4})")),
    # "1番15号", "23番3号"
    ("ja_ban", re.compile(TOWN + r"\s*(?P<c>\d{1,4})\s*番地?\s*(?P<b>\d{1,4})\s*号?")),
    # "恵比寿南1-14-15", "Udagawacho, 29-2", "1-10-6"
    ("dash", re.compile(TOWN + r"\s*(?P<c>\d{1,4})\s*-\s*(?P<b>\d{1,4})(?:\s*-\s*(?P<g>\d{1,4}))?(?:\s*-\s*(?P<r>\d{1,4}))?(?![\d階Ff])")),
]


def latin_town_near(before: str, after: str) -> str:
    """A single Latin word right before the numbers (ending a comma chunk) or right after them."""
    chunk = before.rstrip(" ,").split(",")[-1].strip()
    if LATIN_WORD_RE.match(chunk) and chunk.lower() not in NOISE_WORDS:
        return chunk
    tok = after.strip(" ,").split(",")[0].strip().split(" ")
    if len(tok) == 1 and LATIN_WORD_RE.match(tok[0]) and tok[0].lower() not in NOISE_WORDS:
        return tok[0]
    return ""


def parse(address: str) -> dict:
    """Parse an address string. Returns town, nums, building, floor, floor_how, form, rest."""
    s = normalize(address)
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if unicodedata.category(c) != "Mn" or not c.isascii() and c not in "\u0304\u0302")
    s = unicodedata.normalize("NFKC", s.replace("\u0304", "").replace("\u0302", ""))
    s = re.sub(r"〒\s*\d{1,3}-?\d{0,4}", " ", s)
    s = re.sub(r"(?<!\d)\d{3}-\d{4}(?!\d)", " ", s)
    s = ADMIN_RE.sub(" ", s)
    s = LATIN_ADMIN_RE.sub(" ", s)
    s = re.sub(r"\s+", " ", s).strip(" ,")
    out = {"town": "", "town_latin": "", "nums": [], "building": "", "floor": None, "floor_how": "", "form": "none",
           "rest": s}
    if not s:
        return out
    for form, rx in PATTERNS:
        m = rx.search(s)
        if not m:
            continue
        g = m.groupdict()
        nums = [int(g[k]) for k in ("c", "b", "g") if g.get(k)]
        town = (g.get("town") or "").strip(" ,")
        before, after = s[:m.start()], s[m.end():]
        if form == "dash" and town and LATIN_WORD_RE.match(town) is None and re.search(r"[A-Za-z]", town):
            town = ""
        latin = ""
        if len(town) == 1 and latin_town_near(before, after):  # "Nishiogikita, 北3丁目" -> the Latin word
            town = ""
        if town and LATIN_WORD_RE.match(town):
            latin, town = town, ""
        if not town:
            latin = latin or latin_town_near(before, after)
            if latin:
                before = re.sub(re.escape(latin) + r"\s*,?\s*$", " ", before)
                after = re.sub(r"^\s*,?\s*" + re.escape(latin), " ", after)
            # a Japanese town ending the chunk before a comma: "道玄坂, 2-28-2"
            if not latin:
                chunk = before.rstrip(" ,").split(",")[-1].strip()
                if chunk and re.fullmatch(r"[一-龥ぁ-んァ-ヶー]{2,8}", chunk) and before.rstrip().endswith(","):
                    town = chunk
                    before = before.rstrip(" ,")[: -len(chunk)]
        rest = (before + " " + after).strip()
        room = g.get("r")
        if room and len(room) >= 3:
            rest += f" {room}号室"
        out.update(form=form, town=town, town_latin=latin, nums=nums, rest=rest)
        break
    fl, how = read_floor(out["rest"])
    out["floor"], out["floor_how"] = fl, how
    out["building"] = strip_tokens(out["rest"])
    return out


def town_key(town: str) -> str:
    """Normalize a town name for grouping (drop trailing 丁目 words, lower-case Latin)."""
    t = normalize(town).replace(" ", "").lower()
    return re.sub(r"(丁目|町目)$", "", t)


if __name__ == "__main__":
    tests = [
        "Udagawacho, 29−2 渋谷センター街マイアミビル 2F", "25-5 道玄坂2丁目", "1 6 1 Higashishinbashi", "4-7 Ebisuminami 1-Chōme",
        "西荻マイロード マップ16 杉並区西荻南3-24-1", "Nishiogikita, 北三丁目21−13 ブックスブンショードー １階", "歌舞伎町 1丁目 サブナード1号",
        "3F, 東京都渋谷区恵比寿南１－５－５", "セノビル7F, 3丁目-18-4", "Kyowa Bldg, 1 Chome-18-13 Shinbashi", "205 1 Chome-2-10 Ebisuminami",
        "道玄坂, 2-28-2MMビル地下1階", "N.Bldg, 32-6 Udagawacho", "1-chōme-20 Dōgenzaka", "新橋3 11-5 新橋共同ビル2F",
        "新橋1-5-5 グランベル銀座ビル2 7F", "西新宿1丁目西口地下街1番地", "道玄坂1丁目5-7 キングビル B2F~3F", "〒15恵比寿南１丁目１８−９",
        "Mm, 6F, 2 Chome-28-2 Dogenzaka", "Shinbashi, 2 Chome−16−1 ニュー新橋ビル 地下 1階55番", "Ginza 8 5 GINZA NINE",
        "新宿3丁目21-4 第2サンパークビル4F", "新橋2丁目20-15 新橋駅前ビル1号館 1F", "東京都港区新橋2-18-2　",
        "東京都渋谷区恵比寿１丁目５−２", "恵比寿南1-14-15ラレンヌ恵比寿3F", "Ebisuminami, 2 Chome−3−13 Yamanen Bldg., 1階",
        "1 Chome-1-1-3 Ebisuminami", "Ebisu, 1 Chome−8−14 B1", "渋谷区恵比寿1-20-1 恵比寿コンフォート3F(haconiwa内)",
        "恵比寿4丁目4-15 バルビゾンビル105 B1F", "東京都港区新橋二丁目15番3号　１階", "東京都渋谷区道玄坂二丁目9番10号",
        "東京都新宿区西新宿１丁目９番", "神奈川県横浜市青葉区美しが丘1-1-2　３Ｆ", "渋谷区恵比寿西1-13-7  3階",
        "東京都渋谷区恵比寿西1丁目7番5号篠崎ビル２階", "Ebisuminami, 1 Chome−18−9 TimeZoneヒルトップビル 4F",
        "3 Chome-16-9 Higashi", "宇田川町25番3号", "恵比寿南2丁目3-12 je1ビル2F", "西荻北3-21-2 2nd Floor",
        "東京都杉並区西荻南三丁目25番27号", "道玄坂2-10-12 新大宗ビル1号館 B1",
    ]
    for t in tests:
        p = parse(t)
        print(t, "->", p["town"], p["nums"], repr(p["building"]), p["floor"], p["floor_how"])
