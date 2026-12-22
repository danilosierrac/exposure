// Keeps the year and the age of the joke up to date
const y=new Date().getFullYear(),n=y-2017,W=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen'];document.querySelector('[data-year]').textContent=y;document.querySelector('[data-since]').textContent=W[n]||n
