let autoMap = {
	shopifyOptions: false,
	shopifyProductLevelMetafields: false,
	shopifyVariantLevelMetafields: false,
	// Which field of a metaobject holds its value, first match wins. "color-pattern:color" = for the
	// metafield "color-pattern" use its "color" field; "label" = for every other metafield use "label".
	metafieldValueFrom: ["color-pattern:color", "label"],
	useTranslations: true,
	locale: "en", // the locale= of the feed url, in lowercase
}

const HIERARCHIES_BLACKLIST = [ // Remove any breadcrumb path that contains one of the words listed in this array.
	"Hierarchy to be removed 1",
	"Hierarchy to be removed 2",
	"Hierarchy to be removed 3",
];

const KEY_TRANSLITERATIONS = {
	'æ': 'ae', 'Æ': 'Ae',
	'ø': 'oe', 'Ø': 'Oe',
	'å': 'aa', 'Å': 'Aa',
	'ä': 'ae', 'Ä': 'Ae',
	'ö': 'oe', 'Ö': 'Oe',
	'ü': 'ue', 'Ü': 'Ue',
	'ß': 'ss',
	'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e',
	'á': 'a', 'à': 'a', 'â': 'a',
	'í': 'i', 'ì': 'i', 'î': 'i',
	'ó': 'o', 'ò': 'o', 'ô': 'o',
	'ú': 'u', 'ù': 'u', 'û': 'u',
	'ñ': 'n', 'ç': 'c',
};

function attributesObjectKeySanitizer(key){
	// 1. Transliterate known special characters so meaning is retained.
	let result = key.replace(/[æØøåÆÅäÄöÖüÜßéèêëáàâíìîóòôúùûñç]/g,
		(ch) => KEY_TRANSLITERATIONS[ch] ?? ch
	);

	// 2. Normalize remaining accented characters via Unicode decomposition,
	//    then strip the combining marks left behind (e.g. "š" -> "s").
	result = result.normalize('NFKD').replace(/\p{M}/gu, '');

	// 3. Replace anything still illegal in an identifier with '_'.
	result = result.replace(/[^A-Za-z0-9_$]/g, '_');

	// 4. Identifiers can't start with a digit.
	if (/^[0-9]/.test(result)) {
		result = '_' + result;
	}

	// 5. Guard against an empty result (input was entirely illegal chars).
	if (result === '') {
		result = '_';
	}

	return result;
}

function metafieldValueSelector(metafield, fields) {
	const matchedKey = autoMap.metafieldValueFrom.find((key) => {
		if (key.includes(":")) {
			const [target, source] = key.split(":");
			return target === metafield && fields[source]?.value !== undefined;
		}
		return fields[key]?.value !== undefined;
	});

	if (!matchedKey) return undefined;

	const lookupKey = matchedKey.includes(":")
		? matchedKey.split(":")[1]
		: matchedKey;

	return fields[lookupKey]?.value;
}

function parseIfJson(property) {
	if (/^(true|false)$/.test(property)) return property; // keep "true" / "false" as text, parsed they would become 1 / 0 or disappear.
	try {
		return JSON.parse(property);
	} catch (error) {
		return property;
	}
}

function transform(product:any): TransformationResult {

	if(product.vendor){
		HIERARCHIES_BLACKLIST.push(product.vendor); // add the products brand to the list of words being removed from hierarchies (remove brand from hierarchies).
	}

	let shopifyOptionsObject = {
		extraData: {},
		extraDataNumber: {},
		extraDataList: {}
	};

	if(autoMap.shopifyOptions && product.options){
		(typeof product.options === 'object' ? Object.values(product.options) : product.options).forEach((option) => { // determine whether options property is an array or Object. If an object, convert to array.
			if(Array.isArray(option.values)){
				shopifyOptionsObject.extraDataList[`PO_${attributesObjectKeySanitizer(option.name)}`] = option.values;
			}
			else if(!isNaN(option.values)){
				shopifyOptionsObject.extraDataNumber[`PO_${attributesObjectKeySanitizer(option.name)}`] = Number(option.values);
			}
			else{
				shopifyOptionsObject.extraData[`PO_${attributesObjectKeySanitizer(option.name)}`] = option.values;
			}
		});
	};

	if(autoMap.shopifyProductLevelMetafields && product.metafields){
		Object.values(product.metafields).forEach((metafield) => { // product metafields are stored as whatever the value of the data type assigned it as.

			let metafieldValue;

			if(metafield["type"] === "list.metaobject_reference"){ // if metafield is a metaobject reference of the array type.
				if(Array.isArray(metafield.references) && metafield.references.length){
					metafieldValue = metafield.references.map(reference => (autoMap.useTranslations && reference.translations && Object.values(reference.translations).length) ? Object.values(reference.translations)[0]?.value : metafieldValueSelector(metafield.key,reference.fields))
				}
			}
			else if(metafield["type"] === "metaobject_reference"){
				if(metafield.reference){
					metafieldValue = (autoMap.useTranslations && metafield.reference.translations && Object.values(metafield.reference.translations).length) ? Object.values(metafield.reference.translations)[0]?.value : metafieldValueSelector(metafield.key,metafield.reference.fields);
				}
			}
			else{
				metafieldValue = parseIfJson((autoMap.useTranslations && metafield.translations && Object.values(metafield.translations).length) ? Object.values(metafield.translations)[0]?.value : metafield.value);
			}

			if(Array.isArray(metafieldValue)){
				metafieldValue = metafieldValue.map(value => typeof value === "object" ? JSON.stringify(value) : value); // if content of parsed array is object, stringify objects to allow them in our system.
				shopifyOptionsObject.extraDataList[`PM_${attributesObjectKeySanitizer(metafield.key)}`] = metafieldValue;
			}
			else if(typeof metafieldValue != 'boolean' && !isNaN(metafieldValue)){
				shopifyOptionsObject.extraDataNumber[`PM_${attributesObjectKeySanitizer(metafield.key)}`] = Number(metafieldValue);
			}
			else if(typeof metafieldValue === 'object'){
				shopifyOptionsObject.extraData[`PM_${attributesObjectKeySanitizer(metafield.key)}`] = JSON.stringify(metafieldValue);
			}
			else if(metafieldValue){
				shopifyOptionsObject.extraData[`PM_${attributesObjectKeySanitizer(metafield.key)}`] = metafieldValue;
			}
		});
	};

	if(autoMap.shopifyVariantLevelMetafields && product.productvariants){
		product.productvariants.forEach((variant) => { // variant metafields are *ALWAYS* stored as an array value, in order to push additional values of the same name, as opposed to overwriting them.
			if(!variant.metafields) return;
			Object.values(variant.metafields).forEach((metafield) => {

				let metafieldValue;

				if(metafield["type"] === "list.metaobject_reference"){ // if metafield is a metaobject reference of the array type.
					if(Array.isArray(metafield.references) && metafield.references.length){
						metafieldValue = metafield.references.map(reference => (autoMap.useTranslations && reference.translations && Object.values(reference.translations).length) ? Object.values(reference.translations)[0]?.value : metafieldValueSelector(metafield.key,reference.fields))
					}
				}
				else if(metafield["type"] === "metaobject_reference"){
					if(metafield.reference){
						metafieldValue = (autoMap.useTranslations && metafield.reference.translations && Object.values(metafield.reference.translations).length) ? Object.values(metafield.reference.translations)[0]?.value : metafieldValueSelector(metafield.key,metafield.reference.fields);
					}
				}
				else{
					metafieldValue = parseIfJson((autoMap.useTranslations && metafield.translations && Object.values(metafield.translations).length) ? Object.values(metafield.translations)[0]?.value : metafield.value);
				}

				if(Array.isArray(metafieldValue)){
					metafieldValue = metafieldValue.map(value => typeof value === "object" ? JSON.stringify(value) : value); // if content of parsed array is object, stringify objects to allow them in our system.
				}
				else if(typeof metafieldValue === "object"){
					metafieldValue = JSON.stringify(metafieldValue);
				}

				const list = (shopifyOptionsObject.extraDataList[`VM_${attributesObjectKeySanitizer(metafield.key)}`] = shopifyOptionsObject.extraDataList[`VM_${attributesObjectKeySanitizer(metafield.key)}`] || []);
				if (Array.isArray(metafieldValue)){
					list.push(...metafieldValue);
				}
				else if(metafieldValue){
					list.push(metafieldValue);
				}
			});
		});
	};

	if(Object.keys(shopifyOptionsObject.extraDataList).length){
		shopifyOptionsObject.extraDataList = Object.fromEntries(Object.entries(shopifyOptionsObject.extraDataList).map(([key, value]) => [key, [...new Set(value)]])); // loops through shopifyOptionsObject.extraDataList and ensures that nested arrays has no duplicate values.
	}

	return {
		url: `https://shopify-v2-hr-feed-v2.com/products/${product.handle}`,
		imgUrl: product.featured_image?.url?.replace(/(\.[a-z]{3,4}\?)/i, "_600x$1"),
		title: product.title,
		price: product.contextual_pricing?.min_variant_pricing.price.amount,
		oldPrice: product.contextual_pricing?.min_variant_pricing.compare_at_price?.amount ?? product.contextual_pricing?.min_variant_pricing.price.amount,
		productNumber: product.legacy_resource_id,
		variantProductNumbers: product.productvariants?.map(variant => variant.legacy_resource_id),
		inStock: product.tracks_inventory === false || ((product.variants_sellable?.some(v => /^continue$/gi.test(v.inventory_policy) || v.inventory_quantity > 0) ?? product.productvariants?.some(v => /^continue$/gi.test(v.inventory_policy) || v.inventory_quantity > 0)) ?? (/^continue$/gi.test(product.main_variant?.inventory_policy) || product.main_variant?.inventory_quantity > 0)),
		created: new Date(product.published_at),
		keywords: product.tags?.join(" "),
		hierarchies: product.hierarchies
		?.filter(item => !HIERARCHIES_BLACKLIST // remove nested array if it contains word in blacklist.
			.some(disallowed => Array.isArray(item)
				// ? item.join(",").toLowerCase().includes(disallowed.toLowerCase()) // default matching using "includes", because in scenarios where the array entry has many different words joined on comma, you still want the entire entry removed.
				// : item.toLowerCase().includes(disallowed.toLowerCase()))), // default matching using "includes". Entries here can only be strings, so technically no need to use includes, but was decided upon for the sake of consistency.
				? item.join(",").toLowerCase() === disallowed.toLowerCase() // custom matching using "===", because an entry in the HIERARCHIES_BLACKLIST on "All" inadverdently removed "Alle Accessoires" as it matched part of the phrase.
				: item.toLowerCase() === disallowed.toLowerCase())), // custom matching using "===", just for the sake of consistency. It makes no difference here.
		brand: product.vendor,
		description: (autoMap.useTranslations && product.translations?.[`body_html_${autoMap.locale}`])
		? new DOMParser().parseFromString(product.translations[`body_html_${autoMap.locale}`].value, "text/html").textContent
		: product.description_html
			? new DOMParser().parseFromString(product.description_html, "text/html").textContent
			: null,
		extraData: {
			...shopifyOptionsObject.extraData,
			id: product.main_variant?.legacy_resource_id, // default variant id, the cart id for add-to-cart and wishlist buttons.
			altImage: product.productimages?.filter(image => image.url != product.featured_image.url)[0]?.url, // find all images that aren't the same as the featured image, and use the first of the images found as the altImage.
			sortByTitle: product.title,
			hasVariants: !product.has_only_default_variant, // drives every variant condition in the tiles ("choose variant" vs "add to cart").
		},
		extraDataNumber: {
			...shopifyOptionsObject.extraDataNumber
		},
		extraDataList: {
			...shopifyOptionsObject.extraDataList,
			categoryIds: product.collection_ids
		}
	};
}
