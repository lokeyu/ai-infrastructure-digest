"""
AI Infrastructure Digest — простое Flask-приложение без БД.
Материалы загружаются из materials.py.
"""

from flask import Flask, render_template, abort

from materials import MATERIALS

app = Flask(__name__)


def get_material_by_slug(slug: str):
    """Возвращает материал по slug или None."""
    for item in MATERIALS:
        if item["slug"] == slug:
            return item
    return None


@app.route("/")
def index():
    """Главная страница с карточками материалов."""
    return render_template("index.html", materials=MATERIALS)


@app.route("/material/<slug>")
def material(slug):
    """Страница одного материала."""
    item = get_material_by_slug(slug)
    if item is None:
        abort(404)
    return render_template("material.html", material=item)


@app.errorhandler(404)
def not_found(_e):
    """Простая страница 404 в стиле сайта."""
    return render_template("404.html"), 404


if __name__ == "__main__":
    # debug=True удобно при разработке; для продакшена отключите
    app.run(debug=True, host="127.0.0.1", port=5000)
