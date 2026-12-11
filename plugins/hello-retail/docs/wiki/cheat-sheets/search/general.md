---
source: field
verified: 2026-09-15
---

# Search — General (platform-agnostic)
Platform-agnostic Hello Retail Search snippets. These use HR's own `.hr-*` / `.aw-*` classes and template engine — they work on any platform once HR JS is installed.

For platform-specific variants (Shopify URL patterns, Magento selectors, etc.) see the sibling files.

---

### _Mobile Grid Search_

Layout for the mobile overlay search so product tiles stack two-per-row with rounded corners.

```css
.hr-tab-wrapper {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
}
.hr-tab-body[data-tab='category'] .hr-tab-wrapper {
    display: block;
}

.hr-overlay-search .hr-search-overlay-product {
    padding: 10px;
    position: relative;
    background-color: #ffffff;
    border-radius: 12px;
    -webkit-border-radius: 12px;
    -moz-border-radius: 12px;
    flex-basis: 42%;
    flex-direction: column;
    display: flex;
    margin: 5px auto;
}

.hr-row {
    display: flex;
    flex-direction: column;
    width: 100%;
}

.hr-col-img {
    flex-basis: 120px;
}

.hr-overlay-search > .hr-tabs > .hr-tab-content .hr-tab-header {
    flex-basis: 100%;
}
```

**Variant B — CSS grid, exact 2 columns.** ⚠️ **Old (legacy) mobile overlay searches only** — i.e. designs whose default template has no built-in grid option. Newer search templates ship with a native grid layout option; when the design already offers one, use that instead of this CSS override. Converts the product tab to a strict two-per-row grid without touching the tile markup or the other tabs. The `.hr-tab-header` (the "Søgningen gav …" subtitle) sits inside the same wrapper, so it's lifted out of the grid flow with absolute positioning and the wrapper reserves its height via `margin-top`. Pairs well with a card-style tile (e.g. one ported from the customer's desktop search); if the tiles have their own `margin-bottom`, zero it out so it doesn't stack with the grid `gap`.

```css
.hr-tab-body[data-tab="product"] .hr-tab-wrapper {
    display: grid;
    grid-template-columns: calc(50% - 5px) calc(50% - 5px);
    gap: 10px;
    margin-top: 50px;
    position: relative;
}

.hr-tab-body[data-tab="product"] .hr-tab-wrapper .hr-tab-header {
    position: absolute;
    top: -50px;
    width: 100%;
}
```

---

### _Add redirects in grid search_

All three base variants already import `search_redirects` and call `search_redirects.match_and_go(...)` on keyup, so a base-derived design needs nothing. Use this only on a custom or legacy design that lacks it, and target that design's own input — the base has no `.aw-search-input`; the mobile overlay's input is `#hr-search-input`, the desktop overlay's is `.hr-search > input`.

```javascript
// Add to the top
import "search_redirects";

// Add above engine_options
document.querySelector("#hr-search-input" /* the design's own search input */).addEventListener('keyup', (event) => {
    search_redirects.match_and_go(event.target.value, key)
});
```

---

### _Filter Sorting — DESKTOP_

Sort filter values (sizes, colors, etc.) deterministically: numeric / alphabetical / user-assorted with per-filter `=asc` / `=desc` overrides.

```javascript
// Function
/* text */ var desktop_default_filters_to_sort = ""; // =asc or =desc to control the individual filters sorting directive.
/* text */ var desktop_extraData_filters_to_sort = "length,buckle,width=desc"; // =asc or =desc to control the individual filters sorting directive.
/* text */ var desktop_extraDataList_filters_to_sort = ""; // =asc or =desc to control the individual filters sorting directive.
/* text */ var desktop_add_to_assorted_filters_list = ""; // add label names here in the exact order that they should be sorted in (this will priority sort the provided label names and won't be sorted numerically or alphabetical).
desktop_default_filters_to_sort = desktop_default_filters_to_sort.split(",");
desktop_extraData_filters_to_sort = desktop_extraData_filters_to_sort.split(",");
desktop_extraDataList_filters_to_sort = desktop_extraDataList_filters_to_sort.split(",");
desktop_add_to_assorted_filters_list = desktop_add_to_assorted_filters_list.toLowerCase().split(",");
/* boolean */ var desktop_ascending_filter_sorting = true; // global sorting directive used if no =asc / =desc sorting directive is present for the individual filter.
/* boolean */ var desktop_numbers_first_in_filters = true; // control whether the labels considered to be numerical values should be shown before or after the alphabetical labels.
/* boolean */ var desktop_console_debug = false;
/* text */ var desktop_filter_title_start_with_number_or_contain_number_or_only_number = "start_with_number".toLowerCase(); // start_with_number / contain_number / only_number: control when a the labels in filter dropdowns should be considered numerical.
function sortFiltersDesktop(parentClass, sortingDirective) {
    console.time(`${parentClass} filtering took`);
    var numDesktop = [];
    var alphDesktop = [];
    var assortedDesktop = [];
    if (!document.querySelector(parentClass)) {
        if (desktop_console_debug) {
            console.log(`"${parentClass}" is not a valid filter selector and will not be sorted.`);
        }
        return;
    }
    const parentDesktop = document.querySelector(parentClass);
    var divsDesktop;

    sortingDirective ? parentDesktop.setAttribute("sorting-directive", sortingDirective) : parentDesktop.setAttribute("sorting-directive", "default");
    parentClass.includes("hierarchies") ? divsDesktop = [...parentDesktop.querySelectorAll(`${parentClass} li`)] : divsDesktop = [...parentDesktop.querySelectorAll(`${parentClass} label`)];

    divsDesktop.forEach(function (label) {
        var titleDesktop = label.querySelector(".aw-filter-tag-title").textContent.trim();
        if (desktop_add_to_assorted_filters_list != "") {
            var index = desktop_add_to_assorted_filters_list.indexOf(titleDesktop.toLowerCase());
            if (index != -1) {
                label.setAttribute("user-sorting", index);
            }
        };
        if (label.hasAttribute("user-sorting")) {
            assortedDesktop.push(label);
        }
        else if ((titleDesktop.match(/[^\d]*(\d+).*/) && desktop_filter_title_start_with_number_or_contain_number_or_only_number == "contain_number") || (titleDesktop.match(/^(\d+).*/) && desktop_filter_title_start_with_number_or_contain_number_or_only_number == "start_with_number") || (titleDesktop.match(/^\d+$/) && desktop_filter_title_start_with_number_or_contain_number_or_only_number == "only_number")) {
            if (desktop_filter_title_start_with_number_or_contain_number_or_only_number == "start_with_number") {
                label.setAttribute("num-sorting", titleDesktop.replace(/^(\d+).*/, "$1"));
                numDesktop.push(label);
            }
            else if (desktop_filter_title_start_with_number_or_contain_number_or_only_number == "contain_number") {
                label.setAttribute("num-sorting", titleDesktop.replace(/[^\d]*(\d+).*/, "$1"));
                numDesktop.push(label);
            }
            else {
                label.setAttribute("num-sorting", titleDesktop);
                numDesktop.push(label);
            }
        }
        else {
            label.setAttribute("alph-sorting", titleDesktop.replace(/\d+/, ""));
            alphDesktop.push(label);
        }
    });

    numDesktop.sort(function (a, b) {
        if (sortingDirective) {
            if (sortingDirective == "asc") {
                return a.getAttribute("num-sorting") - b.getAttribute("num-sorting");
            }
            else {
                return b.getAttribute("num-sorting") - a.getAttribute("num-sorting");
            }
        }
        else {
            if (desktop_ascending_filter_sorting) {
                return a.getAttribute("num-sorting") - b.getAttribute("num-sorting");
            }
            else {
                return b.getAttribute("num-sorting") - a.getAttribute("num-sorting");
            }
        }
    });
    alphDesktop.sort(function (a, b) {
        if (sortingDirective) {
            if (sortingDirective == "asc") {
                return (a.getAttribute("alph-sorting").toLowerCase() > b.getAttribute("alph-sorting").toLowerCase() ? 1 : -1);
            }
            else {
                return (b.getAttribute("alph-sorting").toLowerCase() > a.getAttribute("alph-sorting").toLowerCase() ? 1 : -1);
            }
        }
        else {
            if (desktop_ascending_filter_sorting) {
                return (a.getAttribute("alph-sorting").toLowerCase() > b.getAttribute("alph-sorting").toLowerCase() ? 1 : -1);
            }
            else {
                return (b.getAttribute("alph-sorting").toLowerCase() > a.getAttribute("alph-sorting").toLowerCase() ? 1 : -1);
            }
        }
    });
    assortedDesktop.sort(function (a, b) {
        if (sortingDirective) {
            if (sortingDirective == "asc") {
                return a.getAttribute("user-sorting") - b.getAttribute("user-sorting");
            }
            else {
                return b.getAttribute("user-sorting") - a.getAttribute("user-sorting");
            }
        }
        else {
            if (desktop_ascending_filter_sorting) {
                return a.getAttribute("user-sorting") - b.getAttribute("user-sorting");
            }
            else {
                return b.getAttribute("user-sorting") - a.getAttribute("user-sorting");
            }
        }
    });
    if (desktop_numbers_first_in_filters) {
        assortedDesktop.forEach(function (div) { parentDesktop.append(div); });
        numDesktop.forEach(function (div) { parentDesktop.append(div); });
        alphDesktop.forEach(function (div) { parentDesktop.append(div); });
    }
    else {
        assortedDesktop.forEach(function (div) { parentDesktop.append(div); });
        alphDesktop.forEach(function (div) { parentDesktop.append(div); });
        numDesktop.forEach(function (div) { parentDesktop.append(div); });
    }
    console.timeEnd(`${parentClass} filtering took`);
}

// Invocation
if (desktop_default_filters_to_sort != "") {
    desktop_default_filters_to_sort.forEach(function (filter) {
        var sortingDirective = filter.includes("=") ? filter.split("=").pop() : false;
        var filter = filter.includes("=") ? filter.split("=").shift() : filter;
        var filterStructured = `[data-filter='${filter}']`;
        filter == "hierarchies" ? sortFiltersDesktop(`${filterStructured} .aw-filter-list`, sortingDirective) : sortFiltersDesktop(`${filterStructured} .aw-filter-tag-list`, sortingDirective);
    });
}

if (desktop_extraData_filters_to_sort != "") {
    desktop_extraData_filters_to_sort.forEach(function (filter) {
        var sortingDirective = filter.includes("=") ? filter.split("=").pop() : false;
        var filter = filter.includes("=") ? filter.split("=").shift() : filter;
        var filterStructured = `[data-filter='extraData.${filter}']`;
        sortFiltersDesktop(`${filterStructured} .aw-filter-tag-list`, sortingDirective);
    });
}

if (desktop_extraDataList_filters_to_sort != "") {
    desktop_extraDataList_filters_to_sort.forEach(function (filter) {
        var sortingDirective = filter.includes("=") ? filter.split("=").pop() : false;
        var filter = filter.includes("=") ? filter.split("=").shift() : filter;
        var filterStructured = `[data-filter='extraDataList.${filter}']`;
        sortFiltersDesktop(`${filterStructured} .aw-filter-tag-list`, sortingDirective);
    });
}
```

---

### _Filter Sorting — MOBILE_

Mobile counterpart of the desktop sort. Targets the `.hr-search-overlay-filter-wrap` containers.

```javascript
// Function
/* text */ var mobile_default_filters_to_sort = "brand,hierarchies";
/* text */ var mobile_extraData_filters_to_sort = "";
/* text */ var mobile_extraDataList_filters_to_sort = "size=desc,color=asc";
/* text */ var mobile_add_to_assorted_filters_list = "36,42";
mobile_default_filters_to_sort = mobile_default_filters_to_sort.split(",");
mobile_extraData_filters_to_sort = mobile_extraData_filters_to_sort.split(",");
mobile_extraDataList_filters_to_sort = mobile_extraDataList_filters_to_sort.split(",");
mobile_add_to_assorted_filters_list = mobile_add_to_assorted_filters_list.toLowerCase().split(",");
/* boolean */ var mobile_ascending_filter_sorting = true;
/* boolean */ var mobile_numbers_first_in_filters = true;
/* boolean */ var mobile_console_debug = false;
/* text */ var mobile_filter_title_start_with_number_or_contain_number_or_only_number = "only_number".toLowerCase();
function sortFiltersMobile(parentClass, sortingDirective) {
    var numMobile = [];
    var alphMobile = [];
    var assortedMobile = [];
    if (!document.querySelector(parentClass)) {
        if (mobile_console_debug) {
            console.log(`"${parentClass}" is not a valid filter selector and will not be sorted.`);
        }
        return;
    }
    const parentMobile = document.querySelector(parentClass);
    var divsMobile;

    sortingDirective ? parentMobile.setAttribute("sorting-directive", sortingDirective) : parentMobile.setAttribute("sorting-directive", "default");
    parentClass.includes("hierarchies") ? divsMobile = [...parentMobile.querySelectorAll(`${parentClass} li`)] : divsMobile = [...parentMobile.querySelectorAll(`${parentClass} label`)];

    divsMobile.forEach(function (label) {
        var titleMobile = label.querySelector(".aw-filter-tag-title").textContent.trim();
        if (mobile_add_to_assorted_filters_list != "") {
            var index = mobile_add_to_assorted_filters_list.indexOf(titleMobile.toLowerCase());
            if (index != -1) {
                label.setAttribute("user-sorting", index);
            }
        };
        if (label.hasAttribute("user-sorting")) {
            assortedMobile.push(label);
        }
        else if ((titleMobile.match(/[^\d]*(\d+).*/) && mobile_filter_title_start_with_number_or_contain_number_or_only_number == "contain_number") || (titleMobile.match(/^(\d+).*/) && mobile_filter_title_start_with_number_or_contain_number_or_only_number == "start_with_number") || (titleMobile.match(/^\d+$/) && mobile_filter_title_start_with_number_or_contain_number_or_only_number == "only_number")) {
            if (mobile_filter_title_start_with_number_or_contain_number_or_only_number == "start_with_number") {
                label.setAttribute("num-sorting", titleMobile.replace(/^(\d+).*/, "$1"));
                numMobile.push(label);
            }
            else if (mobile_filter_title_start_with_number_or_contain_number_or_only_number == "contain_number") {
                label.setAttribute("num-sorting", titleMobile.replace(/[^\d]*(\d+).*/, "$1"));
                numMobile.push(label);
            }
            else {
                label.setAttribute("num-sorting", titleMobile);
                numMobile.push(label);
            }
        }
        else {
            label.setAttribute("alph-sorting", titleMobile.replace(/\d+/, ""));
            alphMobile.push(label);
        }
    });

    numMobile.sort(function (a, b) {
        if (sortingDirective) {
            if (sortingDirective == "asc") {
                return a.getAttribute("num-sorting") - b.getAttribute("num-sorting");
            }
            else {
                return b.getAttribute("num-sorting") - a.getAttribute("num-sorting");
            }
        }
        else {
            if (mobile_ascending_filter_sorting) {
                return a.getAttribute("num-sorting") - b.getAttribute("num-sorting");
            }
            else {
                return b.getAttribute("num-sorting") - a.getAttribute("num-sorting");
            }
        }
    });
    alphMobile.sort(function (a, b) {
        if (sortingDirective) {
            if (sortingDirective == "asc") {
                return (a.getAttribute("alph-sorting").toLowerCase() > b.getAttribute("alph-sorting").toLowerCase() ? 1 : -1);
            }
            else {
                return (b.getAttribute("alph-sorting").toLowerCase() > a.getAttribute("alph-sorting").toLowerCase() ? 1 : -1);
            }
        }
        else {
            if (mobile_ascending_filter_sorting) {
                return (a.getAttribute("alph-sorting").toLowerCase() > b.getAttribute("alph-sorting").toLowerCase() ? 1 : -1);
            }
            else {
                return (b.getAttribute("alph-sorting").toLowerCase() > a.getAttribute("alph-sorting").toLowerCase() ? 1 : -1);
            }
        }
    });
    assortedMobile.sort(function (a, b) {
        if (sortingDirective) {
            if (sortingDirective == "asc") {
                return a.getAttribute("user-sorting") - b.getAttribute("user-sorting");
            }
            else {
                return b.getAttribute("user-sorting") - a.getAttribute("user-sorting");
            }
        }
        else {
            if (mobile_ascending_filter_sorting) {
                return a.getAttribute("user-sorting") - b.getAttribute("user-sorting");
            }
            else {
                return b.getAttribute("user-sorting") - a.getAttribute("user-sorting");
            }
        }

    });
    if (mobile_numbers_first_in_filters) {
        assortedMobile.forEach(function (div) { parentMobile.append(div); });
        numMobile.forEach(function (div) { parentMobile.append(div); });
        alphMobile.forEach(function (div) { parentMobile.append(div); });
    }
    else {
        assortedMobile.forEach(function (div) { parentMobile.append(div); });
        alphMobile.forEach(function (div) { parentMobile.append(div); });
        numMobile.forEach(function (div) { parentMobile.append(div); });
    }
}

// Invocation
if (mobile_default_filters_to_sort != "") {
    mobile_default_filters_to_sort.forEach(function (filter) {
        var sortingDirective = filter.includes("=") ? filter.split("=").pop() : false;
        var filter = filter.includes("=") ? filter.split("=").shift() : filter;
        var filterStructured = `.hr-search-overlay-filter-wrap[data-filter='${filter}']`;
        filter == "hierarchies" ? sortFiltersMobile(`${filterStructured} .aw-filter-list`, sortingDirective) : sortFiltersMobile(`${filterStructured} .aw-filter-tag-list`, sortingDirective);
    });
}

if (mobile_extraData_filters_to_sort != "") {
    mobile_extraData_filters_to_sort.forEach(function (filter) {
        var sortingDirective = filter.includes("=") ? filter.split("=").pop() : false;
        var filter = filter.includes("=") ? filter.split("=").shift() : filter;
        var filterStructured = `.hr-search-overlay-filter-wrap[data-filter='extraData.${filter}']`;
        sortFiltersMobile(`${filterStructured} .aw-filter-tag-list`, sortingDirective);
    });
}

if (mobile_extraDataList_filters_to_sort != "") {
    mobile_extraDataList_filters_to_sort.forEach(function (filter) {
        var sortingDirective = filter.includes("=") ? filter.split("=").pop() : false;
        var filter = filter.includes("=") ? filter.split("=").shift() : filter;
        var filterStructured = `.hr-search-overlay-filter-wrap[data-filter='extraDataList.${filter}']`;
        sortFiltersMobile(`${filterStructured} .aw-filter-tag-list`, sortingDirective);
    });
}
```

---

### _Filter Sorting — PAGES_

Same idea as desktop/mobile but for Hello Retail **Pages** (category/brand). Uses `[data-filter-name='...']` and Danish filter names by default.

```javascript
// Function
var pages_default_filters_to_sort = "Mærke,Størrelse,Farve";
var pages_add_to_assorted_filters_list = "ONE SIZE,XXS,XXS/XS,XS,XS/S,S,S/M,M,M/L,L,L/XL,XL,XXL,3XL";
pages_default_filters_to_sort = pages_default_filters_to_sort.split(",");
pages_add_to_assorted_filters_list = pages_add_to_assorted_filters_list.toLowerCase().split(",");
var pages_ascending_filter_sorting = true;
var pages_numbers_first_in_filters = true;
var pages_console_debug = true;
var pages_filter_title_start_with_number_or_contain_number_or_only_number = "start_with_number".toLowerCase();
function sortFiltersPages(parentClass, sortingDirective) {
    var numPages = [];
    var alphPages = [];
    var assortedPages = [];
    if (!document.querySelector(parentClass)) {
        if (pages_console_debug) {
            console.log(`"${parentClass}" is not a valid filter selector and will not be sorted.`);
        }
        return;
    }
    const parentPages = document.querySelector(parentClass);
    var divsPages;

    sortingDirective ? parentPages.setAttribute("sorting-directive", sortingDirective) : parentPages.setAttribute("sorting-directive", "default");
    parentClass.includes("Kategorier") ? divsPages = [...parentPages.querySelectorAll(`${parentClass} li`)] : divsPages = [...parentPages.querySelectorAll(`${parentClass} label`)];

    divsPages.forEach(function (label) {
        var titlePages = label.querySelector(".aw-filter-tag-title").textContent.trim();
        if (pages_add_to_assorted_filters_list != "") {
            var index = pages_add_to_assorted_filters_list.indexOf(titlePages.toLowerCase());
            if (index != -1) {
                label.setAttribute("user-sorting", index);
            }
        };
        if (label.hasAttribute("user-sorting")) {
            assortedPages.push(label);
        }
        else if ((titlePages.match(/[^\d]*(\d+).*/) && pages_filter_title_start_with_number_or_contain_number_or_only_number == "contain_number") || (titlePages.match(/^(\d+).*/) && pages_filter_title_start_with_number_or_contain_number_or_only_number == "start_with_number") || (titlePages.match(/^\d+$/) && pages_filter_title_start_with_number_or_contain_number_or_only_number == "only_number")) {
            if (pages_filter_title_start_with_number_or_contain_number_or_only_number == "start_with_number") {
                label.setAttribute("num-sorting", titlePages.replace(/^(\d+).*/, "$1"));
                numPages.push(label);
            }
            else if (pages_filter_title_start_with_number_or_contain_number_or_only_number == "contain_number") {
                label.setAttribute("num-sorting", titlePages.replace(/[^\d]*(\d+).*/, "$1"));
                numPages.push(label);
            }
            else {
                label.setAttribute("num-sorting", titlePages);
                numPages.push(label);
            }
        }
        else {
            label.setAttribute("alph-sorting", titlePages.replace(/\d+/, ""));
            alphPages.push(label);
        }
    });

    numPages.sort(function (a, b) {
        if (sortingDirective) {
            if (sortingDirective == "asc") {
                return a.getAttribute("num-sorting") - b.getAttribute("num-sorting");
            }
            else {
                return b.getAttribute("num-sorting") - a.getAttribute("num-sorting");
            }
        }
        else {
            if (pages_ascending_filter_sorting) {
                return a.getAttribute("num-sorting") - b.getAttribute("num-sorting");
            }
            else {
                return b.getAttribute("num-sorting") - a.getAttribute("num-sorting");
            }
        }
    });
    alphPages.sort(function (a, b) {
        if (sortingDirective) {
            if (sortingDirective == "asc") {
                return (a.getAttribute("alph-sorting").toLowerCase() > b.getAttribute("alph-sorting").toLowerCase() ? 1 : -1);
            }
            else {
                return (b.getAttribute("alph-sorting").toLowerCase() > a.getAttribute("alph-sorting").toLowerCase() ? 1 : -1);
            }
        }
        else {
            if (pages_ascending_filter_sorting) {
                return (a.getAttribute("alph-sorting").toLowerCase() > b.getAttribute("alph-sorting").toLowerCase() ? 1 : -1);
            }
            else {
                return (b.getAttribute("alph-sorting").toLowerCase() > a.getAttribute("alph-sorting").toLowerCase() ? 1 : -1);
            }
        }
    });
    assortedPages.sort(function (a, b) {
        if (sortingDirective) {
            if (sortingDirective == "asc") {
                return a.getAttribute("user-sorting") - b.getAttribute("user-sorting");
            }
            else {
                return b.getAttribute("user-sorting") - a.getAttribute("user-sorting");
            }
        }
        else {
            if (pages_ascending_filter_sorting) {
                return a.getAttribute("user-sorting") - b.getAttribute("user-sorting");
            }
            else {
                return b.getAttribute("user-sorting") - a.getAttribute("user-sorting");
            }
        }
    });
    if (pages_numbers_first_in_filters) {
        assortedPages.forEach(function (div) { parentPages.append(div); });
        numPages.forEach(function (div) { parentPages.append(div); });
        alphPages.forEach(function (div) { parentPages.append(div); });
    }
    else {
        assortedPages.forEach(function (div) { parentPages.append(div); });
        alphPages.forEach(function (div) { parentPages.append(div); });
        numPages.forEach(function (div) { parentPages.append(div); });
    }
}

// Invocation
if (pages_default_filters_to_sort != "") {
    pages_default_filters_to_sort.forEach(function (filter) {
        var sortingDirective = filter.includes("=") ? filter.split("=").pop() : false;
        var filter = filter.includes("=") ? filter.split("=").shift() : filter;
        var filterStructured = `[data-filter-name='${filter}']`;
        filter == "Kategorier" ? sortFiltersPages(`${filterStructured} .aw-filter-list`, sortingDirective) : sortFiltersPages(`${filterStructured} .aw-filter-tag-list`, sortingDirective);
    });
}
```

---

### _Hide / Show filter based on input_

> Variants: desktop-overlay and mobile-overlay (`.hr-search > input`). The embedded variant has no `.hr-search` input of its own.

Toggle a filter container based on whether the search input matches a trigger word. Place the snippet on the last line of the `load_more_results` function. Works with Overlay out of the box — rename `data-filter` and `TRIGGERWORD` as needed.

```javascript
// Placement of snippet: last line in the function named "load_more_results"
// Notes: This works with Overlay out of the box. Just rename the data-filter to the given filter, and the matched value of the input-field to trigger the filter.
var inputValue = document.querySelector(".hr-search > input").value
var mistralFilterContainer = document.querySelector(".aw-filter__single-wrapper[data-filter='extraData.filterName']");

if (document.querySelector(".hr-search > input").value.match(/.*TRIGGERWORD.*/i)) {
    mistralFilterContainer.style.display = "block";
} else {
    mistralFilterContainer.style.display = "none";
}
```

---

### _Collapse a long filter row behind a "More filters" toggle_

> Variants: desktop-overlay and desktop-embedded only. The mobile overlay's filter UI is different markup.

When a config has many facets (9+ is common once size / colour / brand / gender and a few custom fields are all indexed) the filter row eats the fold. Show the first N, hide the rest behind a toggle. The collapse is **CSS-driven** so the extra filters never flash before JS runs, and the button is **authored in the template** so it exists regardless of where the JS call site sits.

**1. `resultTemplate`** — labels as design fields, button as the **last child** of the filter `<ul>`:

```liquid
{# text label_more_filters = "More filters" #}
{# text label_fewer_filters = "Fewer filters" #}
```

```liquid
                {% endif %}
                <li class="hr-show-filters-item">
                    <button type="button" class="hr-show-filters-btn" aria-expanded="false" data-label-more="{{ label_more_filters }}" data-label-fewer="{{ label_fewer_filters }}">{{ label_more_filters }}</button>
                </li>
            </ul>
```

**2. `resultStyles`** — default-collapsed, plus the expanded override. `N = 4` here, so `n+5`:

```css
.hr-overlay-search .aw-full-search-results__filter-wrapper li.aw-filter__single-wrapper:nth-child(n+5):not(.aw-filter__sorting-wrapper) {
	display: none;
}

.hr-overlay-search .aw-full-search-results__filter-wrapper.hr-filters-expanded li.aw-filter__single-wrapper:nth-child(n+5) {
	display: block;
}

.hr-overlay-search .hr-show-filters-item {
	display: flex;
	align-items: center;
	list-style-type: none;
}
```

Style `.hr-show-filters-btn` as the **shop's own** "show more" / secondary button (copy its computed `background` / `border` / `radius` / font). A plain underlined text link reads as body copy and gets reported as "the toggle isn't implemented".

**3. `initializationCode`** — module-level state, then call it wherever `sortFilters()` is called (inside the `yield_template` callback, i.e. once per non-append render):

```javascript
/* number */ var visible_filter_count = 4;
var filters_expanded = false;

function limit_filters() {
	if (!overlay) {
		return;
	}
	var wrapper = overlay.querySelector(".hr-filters .aw-full-search-results__filter-wrapper");
	var item = wrapper ? wrapper.querySelector(".hr-show-filters-item") : null;
	var button = item ? item.querySelector(".hr-show-filters-btn") : null;
	if (!button) {
		return;
	}
	var collapsible = Array.prototype.slice.call(
			wrapper.querySelectorAll(".aw-filter__single-wrapper:not(.aw-filter__sorting-wrapper)")
	);
	var extra = collapsible.slice(visible_filter_count);
	if (!extra.length) {
		item.style.display = "none";
		return;
	}
	if (extra.some(function(filter) { return filter.querySelector(".hr-selected-filter-count"); })) {
		filters_expanded = true;
	}

	function apply_state() {
		wrapper.classList.toggle("hr-filters-expanded", filters_expanded);
		button.textContent = filters_expanded ? button.dataset.labelFewer : button.dataset.labelMore;
		button.setAttribute("aria-expanded", filters_expanded ? "true" : "false");
	}

	button.addEventListener("click", function() {
		filters_expanded = !filters_expanded;
		apply_state();
	});
	apply_state();
}
```

**Gotchas**

- **Exclude the sorting wrapper.** `sorting.asTagList` renders as the **last** `<li>`, so a blunt `:nth-child(n+5)` buries "Sort by" — a primary control — as soon as there are 4+ filters. Both the CSS and the JS above skip `.aw-filter__sorting-wrapper`.
- **`filters_expanded` must live outside the render.** `.hr-results` is `.remove()`d and rebuilt on every non-append `load_more_results(false)`, so a variable scoped inside the callback resets on each filter click and the panel snaps shut under the visitor.
- **Auto-expand when a hidden filter is active** (the `.hr-selected-filter-count` check) — otherwise the visitor filters by a facet and then can't see it.
- **Specificity:** the expanded rule needs the same `:nth-child(n+5)` as the collapse rule (otherwise it loses at `(0,4,1)` vs `(0,5,1)`) **and** must come later in the file.
- **Keep the two numbers in sync** — JS `visible_filter_count = N`, CSS `nth-child(n+N+1)`.
- `:nth-child` counts **all** `<li>` children, so keep the toggle's `<li>` last.
- Hide the toggle when there is nothing to expand, or it sits there doing nothing on narrow result sets.

---

### _Remove unwanted sorting ascending or descending values_

Strip specific sort options (e.g. "Price ascending") from the sort dropdown.

> Important: the label to be removed should literally match `THISSHOULDBEREMOVED` (replace with the actual label text).

```javascript
// Example

document.querySelectorAll(".aw-sorting-tag-list label").forEach(function(item){
    if(item.textContent == "THISSHOULDBEREMOVED"){
        item.remove();
    }
})
```

---

### _Remove customer's page scroll when Embedded or Overlay search is open_

Lock body scroll behind the embedded search overlay.

```css
.hr-search-disable-scroll{
    height: 100vh !important;
    width: 100vw !important;
    overflow: hidden !important;
}
```

---

### _Fix scroll in search_

Allow vertical scrolling inside the search overlay when content exceeds viewport.

```css
max-height: 100vh;
overflow: scroll;
```

---

### _Hide scrollbar from Embedded searches narrower than the viewport_

Cleaner look on webkit browsers.

```css
.hr-overlay-search::-webkit-scrollbar {
    width: 0 !important;
}
```

---

### _Remove cross (X) in desktop search input_

Cross-browser hide of the native "clear" icon on `<input type="search">`.

```css
input[type=search]::-ms-clear {
    display: none;
    width: 0;
    height: 0;
}
input[type=search]::-ms-reveal {
    display: none;
    width: 0;
    height: 0;
}
input[type="search"]::-webkit-search-decoration,
input[type="search"]::-webkit-search-cancel-button,
input[type="search"]::-webkit-search-results-button,
input[type="search"]::-webkit-search-results-decoration {
    display: none;
}
```

---

### _Reset form event listener (Search)_

If the customer's theme binds its own handler to the search button and breaks HR's, clone-and-replace to strip listeners.

```javascript
var searchBtn = document.querySelector(".header-search");
searchBtn.replaceWith(searchBtn.cloneNode(true));
```

Run it right after the device-width guard, before HR binds the trigger. On Viskan every managed
desktop Search config does this for each native trigger, and mobile only when its trigger needs it: [../../platforms/viskan/README.md](../../platforms/viskan/README.md) → Search (managed).

---

### _Add hierarchy path to category content template_

Every base template already renders this hierarchy inline next to the content title, behind the design toggle `{# boolean show_category_content_hierarchy = false #}` — set it to `true` first. Use the snippet below only for a design that has lost that block; the loop variable in the content loop is `ctnt`. Remove `limit : 1` to show all hierarchy levels.

```liquid
<span class="hr-search-overlay-content-hierarchy-wrapper">
    {% for level in ctnt.hierarchy limit : 1 %}
    {% if level != "" and level != ctnt.title %}
    <span class="hr-search-overlay-content-category-hierarchy-category">{{ level }}</span>
    {% unless forloop.last %}
    <span class="hr-search-overlay-content-hierarchy-divider">›</span>
    {% endunless %}
    {% endif %}
    {% endfor %}
</span>
```

```css
.hr-search-overlay-content-hierarchy-wrapper {
    display: block;
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
    font-size: .9em;
    color: #777;
}
```

---

### _Add filters in full search_

Can be added across all templates. *(No code recorded — add when next encountered.)*

---

### _Offset top — push HR overlay below the customer's fixed header_

Read the customer's header height on every viewport resize and apply it as `margin-top` on `.hr-overlay-search`. Use when the customer's header is `position: fixed` and HR's overlay would otherwise hide under it.

```javascript
window.addEventListener("resize", calculateOffset);
function calculateOffset() {
    const header = document.querySelector("#header");
    const _overlay = document.querySelector('.hr-overlay-search');
    if (_overlay && header) _overlay.style.marginTop = header.clientHeight + "px";
}
```

Adapt `#header` to the customer's actual header selector. Common ones: `header.site-header`, `#shopify-section-header`, `.site-navbar`, etc.

> For WooCommerce shops with the **demo store notice** (`.woocommerce-store-notice.demo_store`), use the dedicated MutationObserver variant in [woocommerce.md](./woocommerce.md) instead — that notice changes height when collapsed.

---

### _Highlight search term in category results_

> Variants: desktop-overlay and mobile-overlay (`.hr-search input`). The embedded variant has no `.hr-search` input of its own.

Wrap matches of the search term in `<strong>` inside HR's category content tiles. Must be defined **inside the `activate()` function** so `searcher.search_term` is in scope.

```javascript
function categoryTextBold() {
    var searchInput = document.querySelector(".hr-search input");
    var categoryElements = document.querySelectorAll(".hr-search-overlay-content");
    var searchTerm = searcher.search_term;
    categoryElements.forEach(category => {
        var linkElement = category.querySelector(".hr-search-overlay-content-link");
        if (!linkElement) return;
        var originalText = linkElement.textContent;
        if (searchTerm !== "") {
            var regex = new RegExp(`(${searchTerm})`, "gi");
            linkElement.innerHTML = originalText.replace(regex, `<strong>$1</strong>`);
        }
    });
}
```

Call `categoryTextBold()` after results render.

**Seen on:** a customer storefront onboarding.

> ⚠️ If `searchTerm` could contain regex special characters (`.`, `*`, etc.), escape it first: `searchTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")`.

---

### _Tile fidelity — the copy is the fix, CSS is not_

**The old trap, and the old answer.** Keeping the customer's tile classes byte-for-byte does not by itself guarantee the theme's CSS styles the tile inside the overlay: the theme often reaches the tile through an ancestor the overlay does not reproduce, and the base `search.css` overrides a few things. The classic symptom is titles wrapping one letter per line because the tile collapsed to no width. Until 2026-09 this section told you to diff computed styles and **write CSS** that set every differing property back. That answer is retired: it produced designs whose tiles were Hello Retail markup restyled to look like the shop — exactly what the tile skill exists to prevent.

**The current answer — three causes, three fixes, none of them CSS you write:**

1. **The tile was not copied faithfully** — a root class that also styled the card was stripped, the wrong element was taken as the root, a state-only element or class went missing. Fix it in the tile: `tile-extractor` copies the tile as real HTML, binds it by table, and runs a visual fidelity check before hand-over (its FIDELITY section says what it found). A shell never patches a tile problem with CSS.
2. **The theme's rule needs an ancestor the overlay lacks** — most grids put width, gutters and hover rules on a section wrapper or the grid item. The tile skill reports them as PARENT HOOKS (products-container and cell-level); the shell mirrors those classes onto `hr-products-container` and its cell. That restores the theme's own reach; it authors nothing.
3. **The overlay's own base CSS overrides the theme** — `text-align: center` at the root, the tile-fill sizing, the reset block. These are the shell's sanctioned edits (`search-developer` → `shell-structure.md`): TILE FILL with the surveyed alignment, `product_tile_width`, the reset deletion. Anything the theme scopes to `body.` or an `#id` is restated **verbatim, rescoped** — the theme's values, never yours.

**How to tell which one you are looking at.** After the push, put the Hello Retail tile next to the native tile and look — desktop and 375 px (`search-developer` step 17b; the tile skill's FIDELITY CHECK harness works on the live overlay too). A difference that disappears when you add a class to the container is cause 2. A difference that survives every hook and traces to a rule in `search.css` is cause 3. Everything else is cause 1 and goes back to the tile. When the screenshot does not say why, the computed-style diff below is the lens: it tells you *which property* differs so you can find *whose rule* set it. It is never a list of properties to set back.

```js
// diagnostic only — in the browser with the overlay open
const o = document.querySelector('.hr-overlay-search .<tile-selector>');           // overlay tile
const n = [...document.querySelectorAll('.<tile-selector>')].find(t => !t.closest('.hr-overlay-search')); // native tile
const PROPS = ['display','flexDirection','float','width','height','aspectRatio','objectFit',
               'textAlign','padding','margin','listStyleType','borderTopWidth','borderLeftWidth'];
['', 'img', 'h3', '.price', 'button'].forEach(sel => {            // add the tile's real sub-selectors
  const a = sel ? n.querySelector(sel) : n, b = sel ? o.querySelector(sel) : o;
  if (!a || !b) return;
  const ca = getComputedStyle(a), cb = getComputedStyle(b);
  PROPS.forEach(p => ca[p] !== cb[p] && console.log(sel||'(root)', p, ':', ca[p], '→', cb[p]));
});
```

For each line it prints, find the rule that sets the native value (DevTools → Computed → the arrow to the rule) and read its selector: an ancestor you lack → hook; a `search.css` rule winning → shell edit; neither → the tile.

**Before shipping a Search tile:**

- [ ] Opened the overlay, ran a real query, looked at the rendered tile **next to the native one** (not just the Liquid) — desktop and 375 px.
- [ ] Titles wrap normally; the tile fills its cell; image ratio matches — through TILE FILL, `product_tile_width` and hooks, not tile CSS.
- [ ] Buy button, badges and prices sit where the native tile has them; hover state intact.
- [ ] `resultStyles` holds only the sanctioned shell edits and verbatim rescoped theme rules: no rule keyed on a Hello Retail tile class, no rule that re-creates the native look.
- [ ] Feature controls that need IDs (ATC, wishlist, Quick View) use an ID the **feed actually exposes** — verify, don't assume `productNumber` is the platform's numeric id.

> Platform notes: [lightspeed.md](./lightspeed.md) (the cell-level width case, divider pseudos, SKU-vs-numeric-id), [shopify.md](./shopify.md).

---

### _`show_vertical_link_content` — required for a content-feed tab to actually behave as a separate tab_

**Symptom:** a content-feed type (e.g. Category) is correctly configured via `search_updateLinkContent`, but on the storefront it doesn't show up as its own stable tab — it's missing, or only appears intermittently depending on what's typed.

**Cause:** the mobile design (the one `search_createConfig(MOBILE)` attaches) has two tab-rendering modes controlled by the `show_vertical_link_content` boolean (declared in `resultTemplate`):

- **`false` ("horizontal" mode):** the `product-tab` button is statically hidden (`hr-hidden`) in the initial render, and a JS routine (`toggle_tab_visibility()`) only un-hides each tab — product **or** content-feed — once that tab has real, non-initial-content results for the current query. A content-feed tab can therefore look broken/absent even though the config is correct: it's gated behind "has this type returned real matches yet."
- **`true` ("vertical" mode):** no tab is statically hidden; every configured content type (plus Products) renders as a stable top-level tab from the very first render.

**Fix:** if the ask is "Category (or any content-feed type) needs to be its own separate tab," set `{# boolean show_vertical_link_content = true #}` in `resultTemplate` — no other template/JS change needed. Note this also changes how the content **links themselves** render inside the tab (vertical mode = full-width list rows with a hierarchy breadcrumb + chevron icon; horizontal mode = a horizontal-scrolling row of pill-shaped chips) — that's a visual trade-off to flag to the operator, not just a tab-visibility toggle.

**Seen on:** a mobile overlay search, 2026-08 (EAA accessibility onboarding).

---

### _Init code: imports load before the body, and `searcher.return_filters` reads back undefined_

Two platform behaviours of `initializationCode`, the same on every site.

**The code is not run as written.** The server removes every `import "x";` line and serves the rest wrapped in the runtime module loader:

```javascript
runtime.modules(['a', 'b' /* … every imported module */], function (a, b /* … */) {
    /* the body of initializationCode */
});
```

`helloretail.js` turns that into a function and caches it in localStorage. So:

- Every imported module downloads **before the first line of the body runs**. An early `return` (a mobile width check, a missing trigger element) does not save those downloads, and moving the check above the `import` lines changes nothing.
- The loader fetches each module once per page. A desktop and a mobile config that import the same modules share them.

**`searcher.return_filters` is write-only.** On the `searcher` object (the one with `initial_render`, `yield_template`, `set_offsets`), `return_filters` has a setter and no getter; `filters`, `id`, `offsets`, `search_key`, `search_term` and `sorting` have both. Reading `searcher.return_filters` always gives `undefined`, whatever was assigned, so any guard on it is constant:

```javascript
if (searcher.return_filters !== true) return;   // always returns
if (!searcher.return_filters !== true) return;  // never returns
```

Treat a read of it as dead code or a bug. Deleting a guard that never fires changes nothing. If the code needs the flag, keep it in a local variable where it is set.

---

## Timeline
- 2026-05-19: Initial import from the team's Search cheat sheet (Notion export).
- 2026-05-21: Added Offset Top and Highlight-search-term-in-categories from separate snippets.
- 2026-06-04: Added _Tile CSS parity_ — why an empty CUSTOM_STYLING_BLOCK isn't safe, the native-vs-overlay computed-style diff method, and a pre-ship QA checklist (from a Lightspeed onboarding).
- 2026-08-12: Added _Collapse a long filter row behind a "More filters" toggle_ — CSS-driven collapse + template-authored button, sorting-wrapper exclusion, state-across-rerender and specificity gotchas (source: desktop-embedded search onboarding).
- 2026-08-20: Added _Mobile Grid Search_ Variant B — strict 2-column CSS grid on the product tab with the tab header lifted out of grid flow; legacy templates only, use the native grid option where the design offers one (field-proven list→grid conversion of a live mobile overlay search).
- 2026-08-25: Added _`show_vertical_link_content` — required for a content-feed tab to actually behave as a separate tab_ (source: an EAA accessibility onboarding).
- 2026-09-23: "Tile CSS parity" rewritten as "Tile fidelity": the computed-style diff is a diagnostic, never a source of CSS; differences are a tile fix, a parent hook or a sanctioned shell edit.
- 2026-12-11: Added _Init code: imports load before the body, and `searcher.return_filters` reads back undefined_ — the server wraps the body in the module loader after stripping the `import` lines, and `return_filters` has no getter.
