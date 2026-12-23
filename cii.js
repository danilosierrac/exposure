// The part of an e-invoice that software reads: EN 16931, written as Cross Industry Invoice. ZUGFeRD and Factur-X put it inside the PDF
import { invoice, missing, payTo, date, iso, isVatId } from './core.js?v=fd4070672a';

const e = s => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const t = (n, v, a = '') => v === '' || v == null ? '' : `<${n}${a}>${v}</${n}>`, r = (n, v, a) => t('ram:' + n, v, a), m = n => n.toFixed(2);
const at = v => { const d = v && date(v, true); return d ? `<udt:DateTimeString format="102">${iso(d).replace(/-/g, '')}</udt:DateTimeString>` : ''; };
// "Sonnenallee 1 / 12045 Berlin" becomes street, postcode and city
export const split = a => { const l = String(a || '').split(/\n|,\s*/).map(q => q.trim()).filter(Boolean), last = l.pop() || '', z = last.match(/^((?:[A-Z]{1,2}-)?\d[\d\s-]{2,6}\d(?:\s?[A-Z]{2}(?=\s))?)\s+(.+)$/); return { zip: z ? z[1] : '', city: z ? z[2] : last, one: l[0] || '', two: l.slice(1).join(', ') }; };
const party = (tag, id, name, addr, land, tax) => { const a = split(addr); return r(tag, r('ID', e(id)) + r('Name', e(name)) + r('PostalTradeAddress', r('PostcodeCode', e(a.zip)) + r('LineOne', e(a.one)) + r('LineTwo', e(a.two)) + r('CityName', e(a.city)) + r('CountryID', land)) + tax); };

export const ready = x => x.k !== 'quote' && !!(x.no && x.made) && !missing(x).length;
export const xml = x => {
  const v = invoice(x), { net, tax, total } = v.n, cat = { rc: 'AE', small: 'E', out: 'O' }[x.vat] || 'S', to = payTo(x.dest), flat = s => s.replace(/[\s.-]/g, '').toUpperCase();
  const pc = cat === 'O' ? '' : r('RateApplicablePercent', m(v.rate)), reg = s => isVatId(s) ? r('SpecifiedTaxRegistration', r('ID', e(flat(s)), ' schemeID="VA"')) : '', mine = cat === 'O' ? '' : isVatId(x.tax) ? reg(x.tax) : r('SpecifiedTaxRegistration', r('ID', e(x.tax), ' schemeID="FC"'));
  const due = x.c ? '' : at(['owes', 'more'].includes(x.was || x.k) && (x.due || x.when)) || at(x.made);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100" xmlns:qdt="urn:un:unece:uncefact:data:standard:QualifiedDataType:100" xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100" xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">` +
    '<rsm:ExchangedDocumentContext>' + r('GuidelineSpecifiedDocumentContextParameter', r('ID', 'urn:cen.eu:en16931:2017')) + '</rsm:ExchangedDocumentContext>' +
    '<rsm:ExchangedDocument>' + r('ID', e(x.no)) + r('TypeCode', x.c ? 381 : 380) + r('IssueDateTime', at(x.made)) + r('IncludedNote', r('Content', e(v.note))) + '</rsm:ExchangedDocument>' +
    '<rsm:SupplyChainTradeTransaction>' +
    r('IncludedSupplyChainTradeLineItem', r('AssociatedDocumentLineDocument', r('LineID', 1)) + r('SpecifiedTradeProduct', r('Name', e(v.what))) + r('SpecifiedLineTradeAgreement', r('NetPriceProductTradePrice', r('ChargeAmount', m(net)))) + r('SpecifiedLineTradeDelivery', r('BilledQuantity', 1, ' unitCode="C62"')) + r('SpecifiedLineTradeSettlement', r('ApplicableTradeTax', r('TypeCode', 'VAT') + r('CategoryCode', cat) + pc) + r('SpecifiedTradeSettlementLineMonetarySummation', r('LineTotalAmount', m(net))))) +
    r('ApplicableHeaderTradeAgreement', party('SellerTradeParty', x.tax, x.me, x.addr, v.mc, mine) + party('BuyerTradeParty', '', x.who, x.caddr, v.cc, cat === 'O' ? '' : reg(x.ctax || ''))) +
    `<ram:ApplicableHeaderTradeDelivery>${r('ActualDeliverySupplyChainEvent', r('OccurrenceDateTime', at(x.done)))}</ram:ApplicableHeaderTradeDelivery>` +
    r('ApplicableHeaderTradeSettlement', r('PaymentReference', e(x.no)) + r('InvoiceCurrencyCode', v.cur) +
      r('SpecifiedTradeSettlementPaymentMeans', to.iban ? r('TypeCode', 58) + r('PayeePartyCreditorFinancialAccount', r('IBANID', to.iban) + r('AccountName', e(x.me))) : r('TypeCode', 68) + r('Information', e('https://' + to.text))) +
      r('ApplicableTradeTax', r('CalculatedAmount', m(tax)) + r('TypeCode', 'VAT') + (cat === 'S' ? '' : r('ExemptionReason', e(v.note))) + r('BasisAmount', m(net)) + r('CategoryCode', cat) + pc) +
      (due ? r('SpecifiedTradePaymentTerms', r('DueDateDateTime', due)) : '') +
      r('SpecifiedTradeSettlementHeaderMonetarySummation', r('LineTotalAmount', m(net)) + r('TaxBasisTotalAmount', m(net)) + r('TaxTotalAmount', m(tax), ` currencyID="${v.cur}"`) + r('GrandTotalAmount', m(total)) + r('DuePayableAmount', m(total))) +
      (x.c ? r('InvoiceReferencedDocument', r('IssuerAssignedID', e(x.ref)) + r('FormattedIssueDateTime', at(x.rd).replace(/udt:/g, 'qdt:'))) : '')) +
    '</rsm:SupplyChainTradeTransaction></rsm:CrossIndustryInvoice>';
};
