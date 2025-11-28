"""Custom template filters for markdown conversion"""

from django import template
from django.utils.safestring import mark_safe
import re

register = template.Library()


@register.filter(name='markdown_to_html')
def markdown_to_html(text):
    """Convert simple markdown to HTML"""
    if not text:
        return ''
    
    # Convert markdown headings to HTML (order matters - longest first!)
    text = re.sub(r'^#### (.+)$', r'<h4>\1</h4>', text, flags=re.MULTILINE)
    text = re.sub(r'^### (.+)$', r'<h3>\1</h3>', text, flags=re.MULTILINE)
    text = re.sub(r'^## (.+)$', r'<h2>\1</h2>', text, flags=re.MULTILINE)
    text = re.sub(r'^# (.+)$', r'<h1>\1</h1>', text, flags=re.MULTILINE)
    
    # Convert **bold** to <strong>
    text = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', text)
    
    # Convert numbered lists
    text = re.sub(r'^(\d+)\. (.+)$', r'<li>\2</li>', text, flags=re.MULTILINE)
    
    # Wrap consecutive <li> in <ol>
    text = re.sub(r'(<li>.*?</li>\n)+', lambda m: f'<ol>{m.group(0)}</ol>\n', text, flags=re.DOTALL)
    
    # Convert links [text](url) to <a>
    text = re.sub(r'\[([^\]]+)\]\(([^\)]+)\)', r'<a href="\2" class="text-blue-600 hover:underline">\1</a>', text)
    
    # Add paragraphs (split by double newline)
    paragraphs = text.split('\n\n')
    html_paragraphs = []
    for para in paragraphs:
        para = para.strip()
        if para and not para.startswith('<h') and not para.startswith('<ol') and not para.startswith('<ul'):
            # Replace single newlines with <br>
            para = para.replace('\n', '<br>\n')
            html_paragraphs.append(f'<p>{para}</p>')
        else:
            html_paragraphs.append(para)
    
    text = '\n\n'.join(html_paragraphs)
    
    return mark_safe(text)
