document.addEventListener('DOMContentLoaded', () => {
    const translationsDataElement = document.getElementById('translations-data');
    if (!translationsDataElement) {
        console.error('Translation data element not found!');
        return;
    }

    const translations = JSON.parse(translationsDataElement.textContent);

    const translatePage = () => {
        document.querySelectorAll('[data-translate-key]').forEach(element => {
            const key = element.getAttribute('data-translate-key');
            if (translations[key]) {
                element.innerHTML = translations[key];
            }
        });

        document.querySelectorAll('[data-translate-placeholder-key]').forEach(element => {
            const key = element.getAttribute('data-translate-placeholder-key');
            if (translations[key]) {
                element.placeholder = translations[key];
            }
        });
    };

    const setupLanguageSwitcher = () => {
        const langSwitcher = document.querySelector('.language-switcher');
        if (!langSwitcher) return;

        const currentLangCode = langSwitcher.dataset.currentLang;

        langSwitcher.addEventListener('click', function() {
            const dropdown = this.querySelector('.lang-dropdown');
            if (dropdown) {
                dropdown.classList.toggle('show-dropdown');
            }
        });

        document.addEventListener('click', function(event) {
            if (!langSwitcher.contains(event.target)) {
                const dropdown = langSwitcher.querySelector('.lang-dropdown');
                if (dropdown && dropdown.classList.contains('show-dropdown')) {
                    dropdown.classList.remove('show-dropdown');
                }
            }
        });

        const langLinks = langSwitcher.querySelectorAll('.lang-dropdown a');
        langLinks.forEach(link => {
            link.addEventListener('click', (event) => {
                const selectedLang = link.dataset.lang;
                if (selectedLang && selectedLang === currentLangCode) {
                    event.preventDefault();
                }
            });
        });
    };

    translatePage();
    setupLanguageSwitcher();
});