from django.db import migrations


def seed_languages(apps, schema_editor):
    Language = apps.get_model('core', 'Language')
    languages = [
        {"name": "English", "code": "en", "icon": "en.png", "dictionary_file": "languages/en.json", "is_active": True},
        {"name": "Ukrainian", "code": "uk", "icon": None, "dictionary_file": "languages/uk.json", "is_active": True},
        {"name": "Polish", "code": "pl", "icon": None, "dictionary_file": "languages/pl.json", "is_active": True},
        {"name": "Georgian", "code": "ka", "icon": None, "dictionary_file": "languages/ka.json", "is_active": True},
        {"name": "Uzbek", "code": "uz", "icon": None, "dictionary_file": "languages/uz.json", "is_active": True},
        {"name": "Tajik", "code": "tg", "icon": None, "dictionary_file": "languages/tg.json", "is_active": True},
        {"name": "Turkmen", "code": "tk", "icon": None, "dictionary_file": "languages/tk.json", "is_active": True},
        {"name": "Belarusian", "code": "be", "icon": None, "dictionary_file": "languages/be.json", "is_active": True},
        {"name": "Kazakh", "code": "kk", "icon": None, "dictionary_file": "languages/kk.json", "is_active": True},
        {"name": "Russian", "code": "ru", "icon": "ru.png", "dictionary_file": "languages/ru.json", "is_active": True},
        {"name": "Arabic", "code": "ar", "icon": None, "dictionary_file": "languages/ar.json", "is_active": True},
        {"name": "French", "code": "fr", "icon": None, "dictionary_file": "languages/fr.json", "is_active": True},
        {"name": "Spanish", "code": "es", "icon": None, "dictionary_file": "languages/es.json", "is_active": True},
        {"name": "Kuwaiti Arabic", "code": "ar_kw", "icon": None, "dictionary_file": "languages/ar_kw.json", "is_active": True},
        {"name": "Niger French", "code": "fr_ne", "icon": None, "dictionary_file": "languages/fr_ne.json", "is_active": True},
    ]

    for lang in languages:
        obj, created = Language.objects.update_or_create(
            code=lang["code"],
            defaults={
                "name": lang["name"],
                "icon": lang["icon"],
                "dictionary_file": lang["dictionary_file"],
                "is_active": lang["is_active"],
            }
        )


def unseed_languages(apps, schema_editor):
    Language = apps.get_model('core', 'Language')
    for code in ["uk", "pl", "ka", "uz", "tg", "tk", "be", "kk", "ar", "fr", "es", "ar_kw", "fr_ne"]:
        try:
            Language.objects.filter(code=code).delete()
        except Exception:
            pass


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0005_language'),
    ]

    operations = [
        migrations.RunPython(seed_languages, reverse_code=unseed_languages),
    ]