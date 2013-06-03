(function () {
  "use strict";

  document.documentElement.className += " lm-js";

  function normalized(value) {
    var text = String(value || "").toLocaleLowerCase();
    if (text.normalize) {
      text = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    return text.replace(/\s+/g, " ").trim();
  }

  function selectedValues(select) {
    var values = [];
    var index;
    for (index = 0; index < select.options.length; index += 1) {
      if (select.options[index].selected && select.options[index].value) {
        values.push(normalized(select.options[index].value));
      }
    }
    return values;
  }

  function initialiseCatalogue(catalogue) {
    var body = catalogue.querySelector("tbody");
    if (!body) {
      return;
    }

    var rows = Array.prototype.slice.call(body.querySelectorAll("tr[data-search]"));
    var search = catalogue.querySelector("[data-lm-search]");
    var filters = Array.prototype.slice.call(
      catalogue.querySelectorAll("select[data-lm-filter]")
    );
    var count = catalogue.querySelector("[data-lm-result-count]");
    var empty = catalogue.querySelector("[data-lm-empty]");
    var reset = catalogue.querySelector("[data-lm-reset]");
    var optionalToggle = catalogue.querySelector("[data-lm-toggle-optional]");

    function update() {
      var query = normalized(search ? search.value : "");
      var visible = 0;

      rows.forEach(function (row) {
        var matchesQuery = !query || normalized(row.getAttribute("data-search")).indexOf(query) !== -1;
        var matchesFilters = filters.every(function (filter) {
          var wanted = selectedValues(filter);
          if (!wanted.length) {
            return true;
          }
          var actual = normalized(row.getAttribute("data-filter-" + filter.getAttribute("data-lm-filter")));
          return wanted.some(function (value) {
            return actual.indexOf(value) !== -1;
          });
        });
        row.hidden = !(matchesQuery && matchesFilters);
        if (!row.hidden) {
          visible += 1;
        }
      });

      if (count) {
        count.textContent = String(visible);
      }
      if (empty) {
        empty.hidden = visible !== 0;
      }
    }

    if (search) {
      search.addEventListener("input", update);
    }
    filters.forEach(function (filter) {
      filter.addEventListener("change", update);
    });
    if (reset) {
      reset.addEventListener("click", function () {
        if (search) {
          search.value = "";
        }
        filters.forEach(function (filter) {
          Array.prototype.forEach.call(filter.options, function (option) {
            option.selected = false;
          });
        });
        update();
      });
    }

    if (optionalToggle) {
      optionalToggle.addEventListener("click", function () {
        var showing = catalogue.getAttribute("data-lm-show-optional") === "true";
        catalogue.setAttribute("data-lm-show-optional", showing ? "false" : "true");
        optionalToggle.setAttribute("aria-expanded", showing ? "false" : "true");
        optionalToggle.textContent = showing ? "Show additional fields" : "Hide additional fields";
      });
    }

    Array.prototype.forEach.call(
      catalogue.querySelectorAll("button[data-lm-sort-key]"),
      function (button) {
        button.addEventListener("click", function () {
          var key = button.getAttribute("data-lm-sort-key");
          var current = button.getAttribute("data-lm-sort-direction") || "none";
          var direction = current === "ascending" ? "descending" : "ascending";

          Array.prototype.forEach.call(
            catalogue.querySelectorAll("button[data-lm-sort-key]"),
            function (other) {
              other.setAttribute("data-lm-sort-direction", "none");
              other.setAttribute("aria-sort", "none");
            }
          );
          button.setAttribute("data-lm-sort-direction", direction);
          button.setAttribute("aria-sort", direction);

          rows.sort(function (left, right) {
            var a = normalized(left.getAttribute("data-sort-" + key));
            var b = normalized(right.getAttribute("data-sort-" + key));
            var aNumber = /^\d+(?:[.,]\d+)?$/.test(a) ? parseFloat(a.replace(",", ".")) : null;
            var bNumber = /^\d+(?:[.,]\d+)?$/.test(b) ? parseFloat(b.replace(",", ".")) : null;
            var result;
            if (aNumber !== null && bNumber !== null) {
              result = aNumber - bNumber;
            } else {
              result = a.localeCompare(b);
            }
            return direction === "ascending" ? result : -result;
          });
          rows.forEach(function (row) {
            body.appendChild(row);
          });
        });
      }
    );

    update();
  }

  Array.prototype.forEach.call(
    document.querySelectorAll("[data-lm-catalogue]"),
    initialiseCatalogue
  );
}());
