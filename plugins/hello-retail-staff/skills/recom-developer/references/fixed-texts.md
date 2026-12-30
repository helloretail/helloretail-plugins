# Fixed texts in a recommendation design — hardcoded, not dashboard inputs

The MCP can write a design, but not the values of its `{% input %}` fields. An input for "Add to cart"
therefore shows an **empty button** until somebody fills it in by hand, on every box of every website.
So:

- **`{% input headline %}` is the only input field in a design.** The heading differs per box, and the
  operator fills it in.
- **Every other text is written in the design itself**: button and badge texts, "From", `aria-label`s,
  the free-shipping texts and threshold.

This holds until the MCP can write input values. A design that already uses more inputs keeps them
when they are filled in: do not convert it unasked.

## One language or several?

List the languages before you ask `tile-extractor` for the tile:

1. Which websites use the design: `website_listForCompany`, then `recoms_list` per website, and look
   for its `designKey`. Their language is in `website_getInfo`.
2. Which websites will use it later: from the card. Not stated and the company has websites in more
   than one language → ask with `AskUserQuestion`, header *Languages*: *Only \<this language\>* /
   *All the company's languages*.

| Result | Do this |
|---|---|
| One language | Write the shop's own words straight into the markup |
| Several languages, and the product URL shows which one | Liquid `case` block, below |
| Several languages on the same product URLs | JavaScript texts, below |

Take every translation from that website itself (its category page, product page or cart). A text the
shop does not show anywhere → propose one and have the operator confirm it. Never leave a language out
silently: list the ones without texts in the hand-off.

## Several languages — Liquid

Recommendation Liquid has no ready-made language variable, so read it from the first product's URL. Put
the block at the very top of `templateCode`. This example is for shops that have the language in the
path right before `/products/` (`shop.example/da/products/…`, as on Shopify):

```liquid
{% assign box_language = "" %}
{% for product in products %}
  {% if forloop.first %}
    {% assign box_language = product.url | split: "#" | first | split: "/products/" | first | split: "/" | last | split: "-" | first %}
  {% endif %}
{% endfor %}
{% case box_language %}
  {% when "da" %}
    {% assign add_to_cart_label = "Læg i kurv" %}
    {% assign sold_out_label = "Udsolgt" %}
  {% when "no" %}
    {% assign add_to_cart_label = "Legg i handlekurv" %}
    {% assign sold_out_label = "Utsolgt" %}
  {% else %}
    {% assign add_to_cart_label = "Lägg i varukorgen" %}
    {% assign sold_out_label = "Slutsåld" %}
{% endcase %}
```

The tile then uses `{{ add_to_cart_label }}` and `{{ sold_out_label }}`.

- **One domain per language** (`shop.dk`, `shop.no`) → use the domain ending instead:
  `product.url | split: "//" | last | split: "/" | first | split: "." | last`, with `{% when "dk" %}`.
- **Another address pattern** → change what the `assign` cuts out.
- **Check the real URLs first**: one product per website with `productData_get`. Do not assume the
  pattern, and do not use the currency: several languages share the euro.
- **`{% else %}` holds the main website's language**, so an unknown address still gets a real text.
- **Every branch sets every label.** A label missing from one branch renders empty in that language.
- Label names: letters and underscores only, named after their role (`sold_out_label`), not after the
  wording.

## Several languages — JavaScript

Only when all languages have the same product URLs, so Liquid cannot tell them apart. The markup
holds the main language, and the script replaces it **before the slider starts**, so the copies the
slider makes get the right text too:

```liquid
<button type="submit" data-hr-text="add_to_cart">Lägg i varukorgen</button>
```

```js
(function () {
  var texts = {
    da: { add_to_cart: "Læg i kurv", sold_out: "Udsolgt" },
    no: { add_to_cart: "Legg i handlekurv", sold_out: "Utsolgt" }
  };
  var language = (document.documentElement.lang || "").toLowerCase().split("-")[0];
  var translated = texts[language];
  if (!translated) return;                                  // main language or unknown → keep the markup
  document.querySelectorAll("#hello-retail-{{ key }} [data-hr-text]").forEach(function (element) {
    var text = translated[element.getAttribute("data-hr-text")];
    if (text) element.textContent = text;
  });
})();
```

Check what the shop writes in `<html lang>` on each language first; Norwegian is often `nb`, not `no`.

## Check it

- Open the draft on **one page per language** and read every button, badge and `aria-label`: none is
  empty and none is in another language.
- A sold-out and an on-sale product count too: their texts are the ones that get forgotten.
