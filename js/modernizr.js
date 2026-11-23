(() => {
    "use strict";

    const root = document.documentElement;

    const features = {
        js: true,
        touchevents: ("ontouchstart" in window) || navigator.maxTouchPoints > 0,
        cssgrid: Boolean(window.CSS && CSS.supports("display", "grid")),
        backdropfilter: Boolean(
            window.CSS &&
            (CSS.supports("backdrop-filter", "blur(4px)") ||
            CSS.supports("-webkit-backdrop-filter", "blur(4px)"))
        ),
        localstorage: (() => {
            try {
                const key = "__yadi_test__";
                localStorage.setItem(key, "1");
                localStorage.removeItem(key);
                return true;
            } catch {
                return false;
            }
        })()
    };

    Object.entries(features).forEach(([name, supported]) => {
        root.classList.remove(`no-${name}`);
        root.classList.add(supported ? name : `no-${name}`);
    });

    window.Modernizr = features;
})();