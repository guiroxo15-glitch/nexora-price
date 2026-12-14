(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const money = value => new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(value);
  const number = id => Number($(id).value);
  const HISTORY_KEY = "nexoraPriceHistoryV2";
  let current = null;

  function readInputs() {
    const data = {cost:number("cost"),packaging:number("packaging"),shipping:number("shipping"),
      feePercent:number("feePercent"),fixedFee:number("fixedFee"),salePrice:number("salePrice")};
    for (const [key,value] of Object.entries(data)) {
      if (!Number.isFinite(value) || value < 0) throw new Error("Confira os campos: não use valores negativos ou vazios.");
    }
    if (data.salePrice <= 0) throw new Error("O preço de venda precisa ser maior que zero.");
    if (data.feePercent >= 100) throw new Error("A taxa percentual deve ser menor que 100%.");
    return data;
  }
  function calculate(price, data) {
    const costs = data.cost + data.packaging + data.shipping;
    const percentFee = price * data.feePercent / 100;
    const fees = percentFee + data.fixedFee;
    const profit = price - costs - fees;
    const breakEven = (costs + data.fixedFee) / (1 - data.feePercent / 100);
    return {price,costs,percentFee,fees,profit,breakEven,margin:price ? profit/price*100 : 0};
  }
  function showError(message="") { $("error").textContent = message; }
  function render() {
    try {
      const data=readInputs(), result=calculate(data.salePrice,data);
      current={data,result}; showError("");
      $("costTotal").textContent=money(result.costs);
      $("feesTotal").textContent=money(result.fees);
      $("profit").textContent=money(result.profit);
      $("profit").style.color=result.profit < 0 ? "var(--red)" : "var(--green)";
      $("margin").textContent=`Margem estimada: ${result.margin.toFixed(1).replace(".",",")}%`;
      $("breakEven").textContent=money(result.breakEven);
      $("results").setAttribute("data-status",result.profit < 0 ? "loss" : "profit");
      $("results").querySelector(".featured").classList.toggle("loss",result.profit < 0);
      return true;
    } catch(error) { showError(error.message); return false; }
  }
  function simulate() {
    if (!render()) return;
    const discount=number("discount");
    if (!Number.isFinite(discount)||discount<0||discount>=100) { $("discountResult").textContent="Informe um desconto entre 0% e 99,99%."; return; }
    const price=current.data.salePrice*(1-discount/100), result=calculate(price,current.data);
    $("discountResult").innerHTML=`Novo preço: <strong>${money(price)}</strong><br>Lucro estimado: <strong style="color:${result.profit<0?'var(--red)':'var(--green)'}">${money(result.profit)}</strong><br>Margem estimada: <strong>${result.margin.toFixed(1).replace(".",",")}%</strong>`;
  }
  function compare() {
    if (!render()) return;
    const a=number("priceA"), b=number("priceB");
    if (![a,b].every(v=>Number.isFinite(v)&&v>0)) {$("compareResult").textContent="Informe dois preços maiores que zero.";return;}
    const ra=calculate(a,current.data), rb=calculate(b,current.data);
    const better=ra.profit===rb.profit?"Os dois preços geram o mesmo lucro.":ra.profit>rb.profit?"O preço 1 gera mais lucro.":"O preço 2 gera mais lucro.";
    $("compareResult").innerHTML=`Preço 1: <strong>${money(a)}</strong> — lucro <strong>${money(ra.profit)}</strong><br>Preço 2: <strong>${money(b)}</strong> — lucro <strong>${money(rb.profit)}</strong><br><strong>${better}</strong>`;
  }
  function loadHistory() {
    try { const data=JSON.parse(localStorage.getItem(HISTORY_KEY)||"[]"); return Array.isArray(data)?data:[]; }
    catch { return []; }
  }
  function renderHistory() {
    const host=$("history"), items=loadHistory();
    host.innerHTML="";
    if (!items.length) {host.innerHTML='<p class="empty">Seus cálculos salvos aparecerão aqui.</p>';return;}
    items.forEach(item=>{
      const row=document.createElement("div"); row.className="history-row";
      const info=document.createElement("div"), title=document.createElement("strong"), sub=document.createElement("span"), amount=document.createElement("div");
      title.textContent=`Venda de ${money(item.price)}`;
      sub.textContent=new Date(item.date).toLocaleString("pt-BR");
      amount.className="amount"; amount.textContent=`Lucro: ${money(item.profit)}`;
      info.append(title,sub);row.append(info,amount);host.append(row);
    });
  }

  function exportPdf() {
    if (!render()) return;
    const {data,result}=current;
    const date=new Date().toLocaleString("pt-BR");
    const report=$("pdfReport");
    const line=(label,value)=>`<div class="pdf-line"><span>${label}</span><strong>${value}</strong></div>`;
    report.innerHTML=`
      <div class="pdf-header">
        <div class="pdf-brand">NEXORA <span>PRICE</span></div>
        <div class="pdf-kicker">RELATÓRIO DE PRECIFICAÇÃO</div>
      </div>
      <p class="pdf-date">Gerado em ${date}</p>
      <h1>Resumo do cálculo</h1>
      <div class="pdf-section">
        <h2>Dados informados</h2>
        ${line("Custo do produto",money(data.cost))}
        ${line("Embalagem",money(data.packaging))}
        ${line("Frete pago por você",money(data.shipping))}
        ${line("Taxa percentual",`${data.feePercent.toFixed(2).replace(".",",")}%`)}
        ${line("Taxa fixa",money(data.fixedFee))}
        ${line("Preço de venda",money(data.salePrice))}
      </div>
      <div class="pdf-section">
        <h2>Resultado estimado</h2>
        ${line("Custos do produto",money(result.costs))}
        ${line("Taxas estimadas",money(result.fees))}
        ${line("Lucro / prejuízo estimado",money(result.profit))}
        ${line("Margem estimada",`${result.margin.toFixed(1).replace(".",",")}%`)}
        ${line("Preço de equilíbrio",money(result.breakEven))}
      </div>
      <div class="pdf-note"><strong>Importante:</strong> este relatório apresenta uma estimativa com base somente nos dados informados. Não inclui impostos, anúncios, devoluções, perdas ou outros custos não preenchidos. As taxas das plataformas podem variar; confira os valores atuais antes de definir seu preço.</div>
      <div class="pdf-footer">NEXORA PRICE • IDEIAS QUE VIRAM POSSIBILIDADES.</div>`;
    report.setAttribute("aria-hidden","false");
    window.print();
    report.setAttribute("aria-hidden","true");
  }

  $("calculate").addEventListener("click",render);
  $("reset").addEventListener("click",()=>{ $("cost").value=30;$("packaging").value=2;$("shipping").value=0;$("feePercent").value=15;$("fixedFee").value=4;$("salePrice").value=60;render(); });
  $("exportPdf").addEventListener("click",exportPdf);
  $("simulate").addEventListener("click",simulate);
  $("compare").addEventListener("click",compare);
  $("save").addEventListener("click",()=>{
    if(!render())return;
    const items=loadHistory();items.unshift({price:current.result.price,profit:current.result.profit,date:new Date().toISOString()});
    try {localStorage.setItem(HISTORY_KEY,JSON.stringify(items.slice(0,30)));renderHistory();showError("Cálculo salvo no histórico.");}
    catch {showError("Não foi possível salvar. Verifique as configurações do navegador.");}
  });
  $("clearHistory").addEventListener("click",()=>{
    if(confirm("Tem certeza de que deseja apagar todo o histórico?")){localStorage.removeItem(HISTORY_KEY);renderHistory();}
  });
  ["cost","packaging","shipping","feePercent","fixedFee","salePrice"].forEach(id=>$(id).addEventListener("input",()=>{render();}));
  render();simulate();compare();renderHistory();
})();