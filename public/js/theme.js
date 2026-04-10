// Immediately invoked to prevent theme flashing on load
(function() {
    const savedTheme = localStorage.getItem('dental_theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
})();
