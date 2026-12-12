"""Кодированные HTTP-ошибки: фронт переводит по коду, а не по русскому тексту.

detail = {"code": "auth.duplicate_email", "message": "русский текст", "params": {...}}
message остаётся русским фолбэком для API-контракта вне браузера; браузерный
клиент показывает перевод из словаря ``error.<code>`` с теми же плейсхолдерами.
"""

from __future__ import annotations

import math

from fastapi import HTTPException


def http_error(status: int, code: str, message: str, **params: object) -> HTTPException:
    detail: dict = {"code": code, "message": message}
    if params:
        # JSON не умеет Infinity/-Infinity: такие границы превращаем в строки.
        detail["params"] = {
            key: str(value) if isinstance(value, float) and not math.isfinite(value) else value
            for key, value in params.items()
        }
    return HTTPException(status_code=status, detail=detail)
