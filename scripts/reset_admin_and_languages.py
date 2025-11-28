import os
import sys
from pathlib import Path

import django


def main():
    # Ensure project root is on sys.path
    project_root = Path(__file__).resolve().parents[1]
    sys.path.insert(0, str(project_root))
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'mtl_django_project.settings')
    django.setup()

    from django.contrib.auth import get_user_model
    from django.conf import settings
    from core.models import Language

    User = get_user_model()

    username = os.environ.get('MTL_ADMIN_USERNAME', 'mtladmin')
    email = os.environ.get('MTL_ADMIN_EMAIL', 'admin@mtlworld.net')
    password = os.environ.get('MTL_ADMIN_PASSWORD', 'MTL!Admin2025#Reset')

    user, created = User.objects.get_or_create(
        username=username,
        defaults={
            'email': email,
            'is_superuser': True,
            'is_staff': True,
            'is_active': True,
        }
    )
    user.email = email
    user.is_superuser = True
    user.is_staff = True
    user.is_active = True
    user.set_password(password)
    user.save()
    print(f"Admin {'created' if created else 'updated'}: {username}")

    lang_defs = [
        ("English", "en"),
        ("Ukrainian", "uk"),
        ("Polish", "pl"),
        ("Georgian", "ka"),
        ("Uzbek", "uz"),
        ("Tajik", "tg"),
        ("Turkmen", "tk"),
        ("Belarusian", "be"),
        ("Kazakh", "kk"),
        ("Russian", "ru"),
        ("Arabic", "ar"),
        ("French", "fr"),
        ("Spanish", "es"),
        ("Kuwaiti Arabic", "ar_kw"),
        ("Niger French", "fr_ne"),
    ]

    media_root = Path(settings.MEDIA_ROOT)
    missing = []
    for name, code in lang_defs:
        rel = f'languages/{code}.json'
        path = media_root / rel
        if not path.exists():
            missing.append(str(path))
        obj, _ = Language.objects.update_or_create(
            code=code,
            defaults={
                'name': name,
                'is_active': True,
            }
        )
        obj.dictionary_file.name = rel
        obj.is_active = True
        obj.save()
    if missing:
        print('Missing dictionary files:')
        for m in missing:
            print('-', m)
    else:
        print('All dictionary files present.')


if __name__ == '__main__':
    try:
        main()
    except Exception as e:
        print('ERROR:', e)
        sys.exit(1)