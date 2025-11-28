# Generated migration for new AI fields

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0010_portpage_word_count_alter_portpage_continent_and_more'),
    ]

    operations = [
        # Remove old fields
        migrations.RemoveField(
            model_name='portpage',
            name='introduction',
        ),
        migrations.RemoveField(
            model_name='portpage',
            name='why_choose_mtl',
        ),
        migrations.RemoveField(
            model_name='portpage',
            name='shipping_methods',
        ),
        migrations.RemoveField(
            model_name='portpage',
            name='about_port',
        ),
        migrations.RemoveField(
            model_name='portpage',
            name='shipping_process',
        ),
        migrations.RemoveField(
            model_name='portpage',
            name='required_documents',
        ),
        migrations.RemoveField(
            model_name='portpage',
            name='faq_section',
        ),
        
        # Update meta_title and h1_title to allow longer text
        migrations.AlterField(
            model_name='portpage',
            name='meta_title',
            field=models.CharField(max_length=70, verbose_name="Meta Title"),
        ),
        migrations.AlterField(
            model_name='portpage',
            name='h1_title',
            field=models.CharField(max_length=100, verbose_name="H1 Title"),
        ),
        
        # Add new fields
        migrations.AddField(
            model_name='portpage',
            name='focus_keyword',
            field=models.CharField(max_length=100, blank=True, verbose_name="Focus Keyword"),
        ),
        migrations.AddField(
            model_name='portpage',
            name='secondary_keywords',
            field=models.TextField(blank=True, verbose_name="Secondary Keywords"),
        ),
        migrations.AddField(
            model_name='portpage',
            name='content',
            field=models.TextField(blank=True, verbose_name="Body Content"),
        ),
    ]
