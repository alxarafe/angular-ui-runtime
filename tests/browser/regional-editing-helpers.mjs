/** ASCII exact decimal text with the locale's ungrouped editing separator. */
export const exactDecimal = '9007199254740993.1234567890123456789000';

export async function localizedDecimal(page, canonical = exactDecimal) {
    return page.evaluate((text) => {
        const locale = document.querySelector('qa-i18n-controls').runtimeOwner.i18n.locale();
        const separator = new Intl.NumberFormat(locale, { useGrouping: false })
            .formatToParts(1.1)
            .find((part) => part.type === 'decimal').value;
        return text.replace('.', separator);
    }, canonical);
}
