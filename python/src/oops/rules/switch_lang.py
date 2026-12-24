from __future__ import annotations

from ..types import Command
from ..utils import get_alias, memoize

target_layout = """qwertyuiop[]asdfghjkl;'zxcvbnm,./QWERTYUIOP{}ASDFGHJKL:"ZXCVBNM<>?"""

greek = """;ςερτυθιοπ[]ασδφγηξκλ΄ζχψωβνμ,./:΅ΕΡΤΥΘΙΟΠ{}ΑΣΔΦΓΗΞΚΛ¨"ΖΧΨΩΒΝΜ<>?"""
korean = """ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ[]ㅁㄴㅇㄹㅎㅗㅓㅏㅣ;'ㅋㅌㅊㅍㅠㅜㅡ,./ㅃㅉㄸㄲㅆㅛㅕㅑㅒㅖ{}ㅁㄴㅇㄹㅎㅗㅓㅏㅣ:"ㅋㅌㅊㅍㅠㅜㅡ<>?"""

source_layouts = [
    """йцукенгшщзхъфывапролджэячсмитьбю.ЙЦУКЕНГШЩЗХЪФЫВАПРОЛДЖЭЯЧСМИТЬБЮ,""",
    """йцукенгшщзхїфівапролджєячсмитьбю.ЙЦУКЕНГШЩЗХЇФІВАПРОЛДЖЄЯЧСМИТЬБЮ,""",
    """ضصثقفغعهخحجچشسیبلاتنمکگظطزرذدپو./ًٌٍَُِّْ][}{ؤئيإأآة»«:؛كٓژٰ\u200cٔء><؟""",
    """/'קראטוןםפ][שדגכעיחלךף,זסבהנמצתץ.QWERTYUIOP{}ASDFGHJKL:"ZXCVBNM<>?""",
    greek,
    korean,
]

source_to_target: dict[str, dict[str, str]] = {
    greek: {
        ";": "q", "ς": "w", "ε": "e", "ρ": "r", "τ": "t", "υ": "y",
        "θ": "u", "ι": "i", "ο": "o", "π": "p", "[": "[", "]": "]",
        "α": "a", "σ": "s", "δ": "d", "φ": "f", "γ": "g", "η": "h",
        "ξ": "j", "κ": "k", "λ": "l", "΄": "'", "ζ": "z", "χ": "x",
        "ψ": "c", "ω": "v", "β": "b", "ν": "n", "μ": "m", ",": ",",
        ".": ".", "/": "/", ":": "Q", "΅": "W", "Ε": "E", "Ρ": "R",
        "Τ": "T", "Υ": "Y", "Θ": "U", "Ι": "I", "Ο": "O", "Π": "P",
        "{": "{", "}": "}", "Α": "A", "Σ": "S", "Δ": "D", "Φ": "F",
        "Γ": "G", "Η": "H", "Ξ": "J", "Κ": "K", "Λ": "L", "¨": ":",
        '"': '"', "Ζ": "Z", "Χ": "X", "Ψ": "C", "Ω": "V", "Β": "B",
        "Ν": "N", "Μ": "M", "<": "<", ">": ">", "?": "?", "ά": "a",
        "έ": "e", "ύ": "y", "ί": "i", "ό": "o", "ή": "h", "ώ": "v",
        "Ά": "A", "Έ": "E", "Ύ": "Y", "Ί": "I", "Ό": "O", "Ή": "H",
        "Ώ": "V",
    },
}

HEAD_LIST = [
    "ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ", "ㅆ",
    "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ",
]
BODY_LIST = [
    "ㅏ", "ㅐ", "ㅑ", "ㅒ", "ㅓ", "ㅔ", "ㅕ", "ㅖ", "ㅗ", "ㅘ", "ㅙ",
    "ㅚ", "ㅛ", "ㅜ", "ㅝ", "ㅞ", "ㅟ", "ㅠ", "ㅡ", "ㅢ", "ㅣ",
]
TAIL_LIST = [
    " ", "ㄱ", "ㄲ", "ㄳ", "ㄴ", "ㄵ", "ㄶ", "ㄷ", "ㄹ", "ㄺ", "ㄻ",
    "ㄼ", "ㄽ", "ㄾ", "ㄿ", "ㅀ", "ㅁ", "ㅂ", "ㅄ", "ㅅ", "ㅆ", "ㅇ", "ㅈ",
    "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ",
]
DOUBLE_LIST = [
    "ㅘ", "ㅙ", "ㅚ", "ㅝ", "ㅞ", "ㅟ", "ㅢ", "ㄳ", "ㄵ", "ㄶ", "ㄺ",
    "ㄻ", "ㄼ", "ㄽ", "ㄾ", "ㅀ", "ㅄ",
]
DOUBLE_MOD_LIST = [
    "ㅗㅏ", "ㅗㅐ", "ㅗㅣ", "ㅜㅓ", "ㅜㅔ", "ㅜㅣ", "ㅡㅣ", "ㄱㅅ",
    "ㄴㅈ", "ㄴㅎ", "ㄹㄱ", "ㄹㅁ", "ㄹㅂ", "ㄹㅅ", "ㄹㅌ", "ㄹㅎ", "ㅂㅅ",
]


@memoize
def _get_matched_layout(script: str) -> str | None:
    parts = script.split(" ")
    for source_layout in source_layouts:
        if all(all(ch in source_layout or ch in "-_" for ch in part) for part in parts):
            return source_layout
    return None


def _switch(ch: str, layout: str) -> str:
    if ch in layout:
        return target_layout[layout.index(ch)]
    return ch


def _switch_script(script: str, layout: str) -> str:
    if layout in source_to_target:
        mapping = source_to_target[layout]
        return "".join(mapping.get(ch, ch) for ch in script)
    return "".join(_switch(ch, layout) for ch in script)


def _decompose_korean(script: str) -> str:
    def _change_double(ch: str) -> str:
        if ch in DOUBLE_LIST:
            return DOUBLE_MOD_LIST[DOUBLE_LIST.index(ch)]
        return ch

    hg_str = ""
    for ch in script:
        if "가" <= ch <= "힣":
            ord_ch = ord(ch) - ord("가")
            hd = ord_ch // 588
            bd = (ord_ch - 588 * hd) // 28
            tl = ord_ch - 588 * hd - 28 * bd
            for jamo in (HEAD_LIST[hd], BODY_LIST[bd], TAIL_LIST[tl]):
                if jamo != " ":
                    hg_str += _change_double(jamo)
        else:
            hg_str += _change_double(ch)
    return hg_str


def _is_korean(script: str) -> bool:
    return any("ㄱ" <= ch <= "ㅎ" or "ㅏ" <= ch <= "ㅣ" or "가" <= ch <= "힣" for ch in script)


def match(command: Command) -> bool:
    if "not found" not in (command.output or ""):
        return False
    if _is_korean(command.script):
        return True
    matched_layout = _get_matched_layout(command.script)
    return bool(matched_layout and _switch_script(command.script, matched_layout) != get_alias())


def get_new_command(command: Command) -> str:
    script = _decompose_korean(command.script) if _is_korean(command.script) else command.script
    matched_layout = _get_matched_layout(script)
    if not matched_layout:
        return script
    return _switch_script(script, matched_layout)
