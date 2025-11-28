eval 'cd /home/mtlworld && date +%Y%m%d_%H%M%S'
eval "cd /home/mtlworld && tar -czf backup_20251123_184833.tar.gz \\
  ai_web_admin/templates/ \\
  ai_web_admin/views.py \\
  ai_web_admin/urls.py \\
  core/templates/ \\
  core/views.py \\
  core/urls.py \\
  media/languages/ \\
  --exclude='*.pyc' \\
  --exclude='__pycache__' && ls -lh backup_20251123_184833.tar.gz"
eval "cd /home/mtlworld && tar --exclude='*.pyc' --exclude='__pycache__' -czf backup_20251123_184833.tar.gz \\
  ai_web_admin/templates/ \\
  ai_web_admin/views.py \\
  ai_web_admin/urls.py \\
  core/views.py \\
  core/urls.py \\
  media/languages/ && ls -lh backup_20251123_184833.tar.gz"
eval 'find /home/mtlworld -name "*.html" -type f ! -path "*/venv/*" ! -path "*/__pycache__/*" -exec grep -l "modal-error" {} \;'
eval 'cd /home/mtlworld && tar -xzf backup_20251123_184833.tar.gz static/js/main.js 2>/dev/null || echo "File not in backup, restoring from git"'
eval 'cd /home/mtlworld && git checkout static/js/main.js 2>&1 || echo "No git, need manual restore"'
eval 'cd /home/mtlworld && find . -name "main.js*" -type f ! -path "./venv/*" ! -path "./__pycache__/*" | head -5'
eval 'wc -l /home/mtlworld/static/js/main.js'
eval 'cd /home/mtlworld && python restore_and_fix_main_js.py'
eval 'cd /home/mtlworld && python3 restore_and_fix_main_js.py'
eval 'cd /home/mtlworld && cp static/js/main.js static/js/main.js.broken && echo "Backed up broken file"'
eval "cd /home/mtlworld && python3 << 'PYEOF'
# Read broken file
with open('static/js/main.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Find the broken section (around line 2189-2198)
print(\"Lines 2185-2200:\")
for i in range(2184, min(2200, len(lines))):
    print(f\"{i+1}: {lines[i]}\", end='')
PYEOF
"
eval 'cd /home/mtlworld && python3 fix_main_js_final.py'
eval 'cd /home/mtlworld && wc -l static/js/main.js && node -c static/js/main.js 2>&1 | head -10'
eval "cd /home/mtlworld && source venv/bin/activate && python << 'PYEOF'
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service
import time

chrome_options = Options()
chrome_options.add_argument('--headless')
chrome_options.add_argument('--no-sandbox')
chrome_options.add_argument('--disable-dev-shm-usage')
chrome_options.add_argument('--window-size=1920,1080')
chrome_options.binary_location = '/usr/bin/chromium'
service = Service('/usr/bin/chromedriver')
driver = webdriver.Chrome(service=service, options=chrome_options)

try:
    # Go to main site
    driver.get('http://localhost:8000/')
    time.sleep(3)
    
    # Find VIN input
    vin_input = driver.find_element(By.ID, 'vin-input')
    track_btn = driver.find_element(By.ID, 'track-vin-btn')
    
    # Enter invalid VIN
    vin_input.send_keys('fwerwe')
    track_btn.click()
    
    print(\"Clicked track button with invalid VIN: fwerwe\")
    time.sleep(5)
    
    # Check for toast notification
    toasts = driver.find_elements(By.ID, 'toast-container')
    if toasts:
        print(f\"✅ Toast container found: {len(toasts)}\")
        toast_text = driver.execute_script(\"return document.getElementById('toast-container')?.innerText || 'No text'\")
        print(f\"Toast text: {toast_text}\")
    else:
        print(\"❌ No toast container found\")
    
    # Check console
    logs = driver.get_log('browser')
    if logs:
        print(f\"\\nConsole logs: {len(logs)}\")
        for log in logs[:5]:
            print(f\"  [{log['level']}] {log['message'][:100]}\")
    
    driver.save_screenshot('/home/mtlworld/VIN_ERROR_TEST.png')
    print(\"\\n✅ Screenshot: VIN_ERROR_TEST.png\")
    
finally:
    driver.quit()
PYEOF
"
eval 'find /home/mtlworld/templates -name "*.html" -type f -exec grep -l "vin" {} \; | head -5'
eval 'cd /home/mtlworld && find . -maxdepth 1 -type f -name "*.py" -o -name "*.md" -o -name "*.txt" | grep -v venv | sort'
eval 'cd /home/mtlworld && python3 cleanup_test_files.py'
eval "cd /home/mtlworld && ls -lh *.{py,md,txt,gz} 2>/dev/null | awk '{print \$9, \$5}' | column -t"
eval 'cd /home/mtlworld && grep -n "Loading\.\.\." static/js/main.js | head -3'
eval 'cd /home/mtlworld && grep -n "showToastNotification" static/js/main.js'
eval 'cd /home/mtlworld && pkill -9 -f "manage.py runserver" && sleep 2 && source venv/bin/activate && python manage.py runserver 0.0.0.0:8000 > /dev/null 2>&1 & echo "Server restarted"'
eval 'cd /home/mtlworld && python3 add_mobile_nav_and_fix_vin.py'
eval 'cd /home/mtlworld && pkill -9 -f "manage.py runserver" && sleep 2 && source venv/bin/activate && python manage.py runserver 0.0.0.0:8000 > /dev/null 2>&1 & echo "Server restarted"'
