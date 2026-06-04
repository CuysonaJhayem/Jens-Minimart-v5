import { useState, useEffect, useRef } from "react";
import { supabase } from "./supabase";
import { Html5Qrcode } from "html5-qrcode";

const G = {
  dark: "#0a1a0d", mid: "#1a3320", card: "#112214", border: "#2a4a2e",
  green: "#2E7D32", bright: "#4CAF50", light: "#81C784", accent: "#A5D6A7",
  text: "#e8f5e9", muted: "#7cb87f", red: "#ef5350", orange: "#FFA726",
  gold: "#FFD54F", white: "#ffffff", purple: "#CE93D8", blue: "#64B5F6",
};

const CATEGORIES = [
  "Beverages", "Snacks", "Canned Goods", "Rice & Grains", "Condiments",
  "Personal Care", "Household", "Frozen Goods", "Dairy", "Vegetables",
  "Fruits", "Meat & Fish", "Liquor", "Tobacco", "Others",
];

const fmt = v => `₱${Number(v).toFixed(2)}`;

const exportCSV = (filename, columns, data) => {
  const header = columns.map(c => `"${c.label}"`).join(",");
  const rows = data.map(row =>
    columns.map(c => {
      const val = typeof c.value === "function" ? c.value(row) : (row[c.key] ?? "");
      return `"${String(val).replace(/"/g, '""')}"`;
    }).join(",")
  );
  const csv = [header, ...rows].join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
};

const Icon = ({ name, size = 20, color = "currentColor" }) => {
  const icons = {
    scan: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="3" y1="12" x2="21" y2="12"/></svg>,
    home: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9,22 9,12 15,12 15,22"/></svg>,
    box: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>,
    utang: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>,
    chart: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/></svg>,
    plus: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    minus: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5"><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    trash: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"><polyline points="3,6 5,6 21,6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>,
    edit: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
    check: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5"><polyline points="20,6 9,17 4,12"/></svg>,
    x: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
    camera: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>,
    user: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
    pay: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>,
    barcode: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"><path d="M3 5v14M7 5v14M11 5v14M15 5v14M19 5v14M21 5v14"/><rect x="2" y="4" width="20" height="16" rx="1" strokeWidth="1.5" fill="none"/></svg>,
    history: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"><polyline points="1,4 1,10 7,10"/><path d="M3.51 15a9 9 0 1 0 .49-4.95L1 10"/><polyline points="12,7 12,12 15,15"/></svg>,
    search: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
    cart: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>,
    cash: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 12h.01M18 12h.01"/></svg>,
    cloud: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>,
    refresh: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"><polyline points="23,4 23,10 17,10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>,
    download: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7,10 12,15 17,10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
    admin: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
    tag: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>,
    signal: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"><line x1="1" y1="6" x2="1" y2="18"/><line x1="6" y1="3" x2="6" y2="21"/><line x1="11" y1="8" x2="11" y2="16"/><line x1="16" y1="5" x2="16" y2="19"/><line x1="21" y1="10" x2="21" y2="14"/></svg>,
  };
  return icons[name] || null;
};

const Modal = ({ open, onClose, title, children }) => {
  if (!open) return null;
  return (
    <div style={{ position:"fixed",inset:0,zIndex:100,display:"flex",alignItems:"flex-end",justifyContent:"center",background:"rgba(0,0,0,0.8)" }}>
      <div style={{ background:G.card,border:`1px solid ${G.border}`,borderRadius:"20px 20px 0 0",width:"100%",maxWidth:480,maxHeight:"90vh",overflowY:"auto" }}>
        <div style={{ padding:"16px 20px 14px",borderBottom:`1px solid ${G.border}`,display:"flex",justifyContent:"space-between",alignItems:"center" }}>
          <span style={{ color:G.text,fontWeight:700,fontSize:17 }}>{title}</span>
          <button onClick={onClose} style={{ background:G.mid,border:"none",cursor:"pointer",color:G.muted,padding:6,borderRadius:8,display:"flex" }}>
            <Icon name="x" size={18} color={G.muted}/>
          </button>
        </div>
        <div style={{ padding:20 }}>{children}</div>
      </div>
    </div>
  );
};

const Input = ({ label, value, onChange, type="text", placeholder="", autoFocus=false }) => (
  <div style={{ marginBottom:14 }}>
    {label && <div style={{ color:G.muted,fontSize:11,marginBottom:6,fontWeight:700,letterSpacing:1,textTransform:"uppercase" }}>{label}</div>}
    <input autoFocus={autoFocus} type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}
      style={{ width:"100%",background:G.mid,border:`1.5px solid ${G.border}`,borderRadius:10,padding:"11px 14px",color:G.text,fontSize:15,outline:"none",boxSizing:"border-box" }}/>
  </div>
);

const Btn = ({ children, onClick, color=G.green, full=false, small=false, disabled=false, style={} }) => (
  <button onClick={onClick} disabled={disabled}
    style={{ background:disabled?"#1e3a22":color,color:disabled?G.muted:G.white,border:"none",borderRadius:small?8:12,
      padding:small?"8px 14px":"13px 20px",fontWeight:700,fontSize:small?13:15,cursor:disabled?"not-allowed":"pointer",
      width:full?"100%":"auto",display:"flex",alignItems:"center",gap:8,justifyContent:"center",...style }}>
    {children}
  </button>
);

// ─── CAMERA SCANNER ──────────────────────────────────────────────────────────
const ScannerView = ({ onScan, onClose }) => {
  const [manualCode, setManualCode] = useState("");
  const [status, setStatus] = useState("starting");
  const [errorMsg, setErrorMsg] = useState("");
  const scannerRef = useRef(null);
  const scannedRef = useRef(false);
  const SCANNER_ID = "jens-qr-reader";

  useEffect(() => {
    const scanner = new Html5Qrcode(SCANNER_ID);
    scannerRef.current = scanner;
    let isRunning = false;
    scanner.start(
      { facingMode: "environment" },
      { fps: 15, qrbox: { width: 260, height: 120 }, formatsToSupport: [0,1,4,5,6,7,8,9,10,11,12,13,14,15,16,17] },
      (decodedText) => {
        if (scannedRef.current) return;
        scannedRef.current = true;
        if (navigator.vibrate) navigator.vibrate(100);
        if (isRunning) {
          scanner.stop().catch(() => {}).finally(() => { isRunning = false; setTimeout(() => onScan(decodedText), 0); });
        } else { setTimeout(() => onScan(decodedText), 0); }
      },
      () => {}
    ).then(() => { isRunning = true; setStatus("scanning"); }).catch((err) => { setStatus("error"); setErrorMsg(String(err)); });
    return () => { if (isRunning) { scanner.stop().catch(() => {}); isRunning = false; } };
  }, []);

  return (
    <div style={{ position:"fixed",inset:0,zIndex:200,background:"#000",display:"flex",flexDirection:"column" }}>
      <div style={{ flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",position:"relative",overflow:"hidden" }}>
        {status === "starting" && (
          <div style={{ position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",textAlign:"center",zIndex:10 }}>
            <div style={{ color:"rgba(255,255,255,0.7)",fontSize:14,marginBottom:8 }}>📷 Starting camera...</div>
            <div style={{ width:28,height:28,border:"2px solid rgba(255,255,255,0.2)",borderTop:`2px solid ${G.bright}`,borderRadius:"50%",animation:"spin 0.8s linear infinite",margin:"0 auto" }}/>
          </div>
        )}
        {status === "error" && (
          <div style={{ textAlign:"center",padding:"0 30px" }}>
            <div style={{ fontSize:36,marginBottom:12 }}>📵</div>
            <div style={{ color:G.red,fontSize:15,fontWeight:700,marginBottom:6 }}>Camera unavailable</div>
            <div style={{ color:"rgba(255,255,255,0.25)",fontSize:10 }}>{errorMsg}</div>
          </div>
        )}
        <div id={SCANNER_ID} style={{ width:"100%",maxWidth:420 }}/>
        {status === "scanning" && (
          <div style={{ position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",width:280,height:120,pointerEvents:"none" }}>
            {[{ top:0,left:0,borderTop:`3px solid ${G.bright}`,borderLeft:`3px solid ${G.bright}` },{ top:0,right:0,borderTop:`3px solid ${G.bright}`,borderRight:`3px solid ${G.bright}` },{ bottom:0,left:0,borderBottom:`3px solid ${G.bright}`,borderLeft:`3px solid ${G.bright}` },{ bottom:0,right:0,borderBottom:`3px solid ${G.bright}`,borderRight:`3px solid ${G.bright}` }].map((s,i)=>(<div key={i} style={{ position:"absolute",width:28,height:28,...s }}/>))}
            <div style={{ position:"absolute",left:8,right:8,height:2,background:`linear-gradient(90deg,transparent,${G.bright},transparent)`,animation:"scanline 1.2s ease-in-out infinite",top:"50%" }}/>
          </div>
        )}
        {status === "scanning" && <p style={{ position:"absolute",bottom:24,color:"rgba(255,255,255,0.65)",fontSize:13,textAlign:"center" }}>Point at barcode · Hold steady</p>}
      </div>
      <div style={{ padding:"16px 20px 28px",gap:10,display:"flex",flexDirection:"column",background:"rgba(0,0,0,0.6)" }}>
        <div style={{ color:"rgba(255,255,255,0.4)",fontSize:11,textAlign:"center",marginBottom:2 }}>OR TYPE MANUALLY</div>
        <div style={{ display:"flex",gap:8 }}>
          <input value={manualCode} onChange={e=>setManualCode(e.target.value)} onKeyDown={e=>e.key==="Enter"&&manualCode.trim()&&onScan(manualCode.trim())}
            placeholder="Type barcode number..." inputMode="numeric"
            style={{ flex:1,background:"rgba(255,255,255,0.1)",border:"1px solid rgba(255,255,255,0.2)",borderRadius:10,padding:"11px 14px",color:"white",fontSize:14,outline:"none" }}/>
          <Btn onClick={()=>manualCode.trim()&&onScan(manualCode.trim())} color={G.green} small disabled={!manualCode.trim()}>Go</Btn>
        </div>
        <Btn onClick={onClose} color="transparent" full style={{ border:"1px solid rgba(255,255,255,0.15)",color:"rgba(255,255,255,0.6)" }}>Cancel</Btn>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}} @keyframes scanline{0%{top:8%}50%{top:88%}100%{top:8%}} #jens-qr-reader__header_message,#jens-qr-reader__status_span,#jens-qr-reader__camera_permission_button,#jens-qr-reader__dashboard{display:none!important} #jens-qr-reader video{border-radius:0!important} #jens-qr-reader{border:none!important;padding:0!important}`}</style>
    </div>
  );
};

// ─── MAIN APP ────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("pos");
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [debts, setDebts] = useState([]);
  const [sales, setSales] = useState([]);
  const [scanning, setScanning] = useState(false);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState(null);
  const [realtimeStatus, setRealtimeStatus] = useState("connecting");

  const [newProductModal, setNewProductModal] = useState(null);
  const [editProductModal, setEditProductModal] = useState(null);
  const [utangModal, setUtangModal] = useState(false);
  const [paymentModal, setPaymentModal] = useState(false);
  const [debtPayModal, setDebtPayModal] = useState(null);
  const [debtHistModal, setDebtHistModal] = useState(null);

  // ─── CREDIT LIST STATE ────────────────────────────────────────────────────
  const [creditCustomers, setCreditCustomers] = useState([]);
  const [creditMgmtModal, setCreditMgmtModal] = useState(false);
  const [newCreditName, setNewCreditName] = useState("");
  const [newCreditNotes, setNewCreditNotes] = useState("");
  const [selectedDebtor, setSelectedDebtor] = useState(null);
  const [creditSearch, setCreditSearch] = useState("");

  const [newProd, setNewProd] = useState({ name:"", price:"", category:"Others" });
  const [utangName, setUtangName] = useState("");
  const [cashInput, setCashInput] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [editForm, setEditForm] = useState({});
  const [editDebtModal, setEditDebtModal] = useState(null);
  const [editDebtName, setEditDebtName] = useState("");
  const [timbangModal, setTimbangModal] = useState(null);
  const [timbangQty, setTimbangQty] = useState("");
  const [chargeModal, setChargeModal] = useState(false);
  const [chargeInput, setChargeInput] = useState("");
  const [chargeName, setChargeName] = useState("");
  const [qtyModal, setQtyModal] = useState(null);
  const [qtyInput, setQtyInput] = useState("1");
  const [showGrid, setShowGrid] = useState(true);
  const cartScrollRef = useRef(null);
  const [posSearch, setPosSearch] = useState("");

  const showToast = (msg, color = G.bright) => { setToast({ msg, color }); setTimeout(() => setToast(null), 3000); };

  const loadData = async () => {
    setLoading(true);
    try {
      const [prodRes, debtRes, salesRes, creditRes] = await Promise.all([
        supabase.from("products").select("*").order("created_at"),
        supabase.from("debts").select("*, debt_history(*)").order("created_at"),
        supabase.from("sales").select("*").order("date", { ascending: false }),
        supabase.from("credit_customers").select("*").order("name"),
      ]);
      if (prodRes.data)  setProducts(prodRes.data);
      if (debtRes.data)  setDebts(debtRes.data.map(d => ({ ...d, history: d.debt_history || [] })));
      if (salesRes.data) setSales(salesRes.data);
      if (creditRes.data) setCreditCustomers(creditRes.data);
    } catch (e) {
      showToast("⚠️ Dili ma-connect sa database", G.red);
    }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  // ─── REALTIME SUBSCRIPTIONS ───────────────────────────────────────────────
  useEffect(() => {
    const channel = supabase
      .channel("realtime-admin-monitor")
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, (payload) => {
        if (payload.eventType === "INSERT") setProducts(prev => [...prev, payload.new]);
        else if (payload.eventType === "UPDATE") setProducts(prev => prev.map(p => p.id === payload.new.id ? payload.new : p));
        else if (payload.eventType === "DELETE") setProducts(prev => prev.filter(p => p.id !== payload.old.id));
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "sales" }, (payload) => {
        setSales(prev => [payload.new, ...prev]);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "debts" }, () => {
        loadData();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "credit_customers" }, () => {
        loadData();
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") setRealtimeStatus("live");
        else if (status === "CLOSED" || status === "CHANNEL_ERROR") setRealtimeStatus("offline");
        else setRealtimeStatus("connecting");
      });
    return () => { supabase.removeChannel(channel); };
  }, []);

  useEffect(() => {
    if (editProductModal) setEditForm({
      name: editProductModal.name,
      price: String(editProductModal.price),
      is_timbang: !!editProductModal.is_timbang,
      category: editProductModal.category || "Others",
    });
  }, [editProductModal]);

  const cartTotal = cart.reduce((s,i) => s + i.price * i.qty, 0);
  const totalDebt = debts.reduce((s,d) => s + Number(d.balance), 0);
  const todaySales = sales.filter(s=>s.date?.startsWith(new Date().toISOString().slice(0,10))).reduce((s,r)=>s+Number(r.total),0);
  const cash = parseFloat(cashInput)||0;

  const addToCart = (product, customPrice = null, customLabel = null) => {
    setShowGrid(false); // auto-hide grid when adding to cart
    if (customPrice !== null) {
      setCart(prev => [...prev, { ...product, barcode: product.barcode + "_" + Date.now(), price: customPrice, qty: 1, label: customLabel || product.name }]);
      return;
    }
    setCart(prev => {
      const ex = prev.find(i => i.barcode === product.barcode);
      if (ex) return prev.map(i => i.barcode===product.barcode ? {...i,qty:i.qty+1} : i);
      return [...prev, { ...product, qty:1 }];
    });
  };

  const handleScan = (code) => {
    const found = products.find(p => p.barcode === code);
    if (found) {
      setScanning(false);
      if (found.is_timbang) { setTimbangModal(found); setTimbangQty(""); }
      else { setQtyModal(found); setQtyInput("1"); }
    } else { setNewProductModal(code); setNewProd({ name:"", price:"", is_timbang: false, category:"Others" }); setScanning(false); }
  };

  const saveNewProduct = async () => {
    if (!newProd.name || !newProd.price) return;
    setSyncing(true);
    const { data, error } = await supabase
      .from("products")
      .insert({ barcode: newProductModal, name: newProd.name, price: parseFloat(newProd.price), is_timbang: !!newProd.is_timbang, category: newProd.category || "Others" })
      .select().single();
    if (data) { addToCart(data); showToast("✅ Product saved to cloud!"); }
    else { showToast("❌ Error saving product", G.red); }
    setNewProductModal(null); setSyncing(false);
  };

  const updateQty = (barcode, delta) => {
    const scrollEl = cartScrollRef.current;
    const savedScroll = scrollEl ? scrollEl.scrollTop : 0;
    setCart(prev => prev.map(i => i.barcode===barcode ? {...i,qty:Math.max(0,i.qty+delta)} : i).filter(i=>i.qty>0));
    if (scrollEl) requestAnimationFrame(() => { scrollEl.scrollTop = savedScroll; });
  };

  const addCharge = () => {
    const amt = parseFloat(chargeInput);
    if (!amt || amt <= 0) return;
    const label = chargeName.trim() ? `${chargeName.trim()} (₱${amt})` : `Extra Charge (₱${amt})`;
    addToCart({ id: "charge_" + Date.now(), name: label, barcode: "CHARGE_" + Date.now(), price: amt, is_timbang: false }, amt, label);
    setChargeModal(false); setChargeInput(""); showToast(`✅ Added extra charge of ₱${amt}`, G.blue);
  };

  const processCash = async () => {
    setSyncing(true);
    const { data } = await supabase.from("sales").insert({ items: cart, total: cartTotal, type: "cash", date: new Date().toISOString() }).select().single();
    if (data) showToast("✅ Sale recorded!");
    else showToast("❌ Error saving sale", G.red);
    setCart([]); setPaymentModal(false); setCashInput(""); setSyncing(false);
  };

  const processUtang = async () => {
    if (!selectedDebtor) return;
    const nameToUse = selectedDebtor.name;
    setSyncing(true);
    const { data: saleData } = await supabase.from("sales").insert({ items: cart, total: cartTotal, type: "utang", date: new Date().toISOString() }).select().single();
    if (saleData) setSales(prev => [saleData, ...prev]);
    const ex = debts.find(d => d.name.toLowerCase() === nameToUse.toLowerCase());
    if (ex) {
      const newBalance = Number(ex.balance) + cartTotal;
      await supabase.from("debts").update({ balance: newBalance }).eq("id", ex.id);
      const { data: histData } = await supabase.from("debt_history").insert({ debt_id: ex.id, items: cart, total: cartTotal, date: new Date().toISOString() }).select().single();
      setDebts(prev => prev.map(d => d.id === ex.id ? { ...d, balance: newBalance, history: [histData, ...d.history] } : d));
    } else {
      const { data: debtData } = await supabase.from("debts").insert({ name: nameToUse, balance: cartTotal }).select().single();
      if (debtData) {
        const { data: histData } = await supabase.from("debt_history").insert({ debt_id: debtData.id, items: cart, total: cartTotal, date: new Date().toISOString() }).select().single();
        setDebts(prev => [...prev, { ...debtData, history: [histData] }]);
      }
    }
    showToast(`✅ Utang ni ${nameToUse} recorded!`, G.orange);
    setCart([]); setUtangModal(false); setSelectedDebtor(null); setSyncing(false);
  };

  // ─── CREDIT LIST CRUD ─────────────────────────────────────────────────────
  const addCreditCustomer = async () => {
    if (!newCreditName.trim()) return;
    const exists = creditCustomers.some(c => c.name.toLowerCase() === newCreditName.trim().toLowerCase());
    if (exists) { showToast("⚠️ Naa nay mao ato nga ngalan!", G.orange); return; }
    setSyncing(true);
    const { data, error } = await supabase.from("credit_customers").insert({ name: newCreditName.trim(), notes: newCreditNotes.trim() || null }).select().single();
    if (data) {
      setCreditCustomers(prev => [...prev, data].sort((a,b)=>a.name.localeCompare(b.name)));
      showToast(`✅ ${data.name} gidugang sa Credit List!`, G.bright);
      setNewCreditName(""); setNewCreditNotes("");
    } else { showToast("❌ Error saving", G.red); }
    setSyncing(false);
  };

  const removeCreditCustomer = async (id, name) => {
    setSyncing(true);
    await supabase.from("credit_customers").delete().eq("id", id);
    setCreditCustomers(prev => prev.filter(c => c.id !== id));
    showToast(`🗑️ ${name} gikuha sa Credit List`, G.red);
    setSyncing(false);
  };

  // Add to credit list AND immediately select — para dili na kinahanglan mag-balik-balik
  const addCreditCustomerAndSelect = async (name, notes = "") => {
    if (!name.trim()) return;
    const exists = creditCustomers.find(c => c.name.toLowerCase() === name.trim().toLowerCase());
    if (exists) { setSelectedDebtor(exists); setCreditSearch(""); return; }
    setSyncing(true);
    const { data } = await supabase.from("credit_customers").insert({ name: name.trim(), notes: notes.trim() || null }).select().single();
    if (data) {
      setCreditCustomers(prev => [...prev, data].sort((a,b)=>a.name.localeCompare(b.name)));
      setSelectedDebtor(data);
      setCreditSearch("");
      showToast(`✅ ${data.name} gidugang sa Credit List!`, G.bright);
    } else { showToast("❌ Error saving", G.red); }
    setSyncing(false);
  };

  const payDebt = async () => {
    const amt = parseFloat(payAmount);
    if (!amt || amt <= 0) return;
    setSyncing(true);
    const newBalance = Math.max(0, Number(debtPayModal.balance) - amt);
    if (newBalance === 0) {
      await supabase.from("debts").delete().eq("id", debtPayModal.id);
      setDebts(prev => prev.filter(d => d.id !== debtPayModal.id));
      showToast(`✅ ${debtPayModal.name} fully paid!`);
    } else {
      await supabase.from("debts").update({ balance: newBalance }).eq("id", debtPayModal.id);
      setDebts(prev => prev.map(d => d.id === debtPayModal.id ? { ...d, balance: newBalance } : d));
      showToast(`✅ Payment recorded. Remaining: ${fmt(newBalance)}`, G.orange);
    }
    setDebtPayModal(null); setPayAmount(""); setSyncing(false);
  };

  const saveDebtName = async () => {
    if (!editDebtName.trim()) return;
    setSyncing(true);
    await supabase.from("debts").update({ name: editDebtName.trim() }).eq("id", editDebtModal.id);
    setDebts(prev => prev.map(d => d.id === editDebtModal.id ? { ...d, name: editDebtName.trim() } : d));
    showToast("✅ Name updated!");
    setEditDebtModal(null); setEditDebtName(""); setSyncing(false);
  };

  const saveEdit = async () => {
    if (!editForm.name || !editForm.price) return;
    setSyncing(true);
    await supabase.from("products")
      .update({ name: editForm.name, price: parseFloat(editForm.price), category: editForm.category || "Others" })
      .eq("id", editProductModal.id);
    setProducts(prev => prev.map(p => p.id === editProductModal.id ? { ...p, ...editForm, price: parseFloat(editForm.price) } : p));
    showToast("✅ Product updated!");
    setEditProductModal(null); setSyncing(false);
  };

  const deleteProduct = async (id) => {
    await supabase.from("products").delete().eq("id", id);
    setProducts(prev => prev.filter(x => x.id !== id));
    showToast("🗑️ Product deleted", G.red);
  };

  // ─── STYLES ──────────────────────────────────────────────────────────────
  const sApp = { minHeight:"100vh",background:G.dark,color:G.text,fontFamily:"'DM Sans',system-ui,sans-serif",maxWidth:480,margin:"0 auto",position:"relative",paddingBottom:68 };
  const sHeader = { background:G.mid,padding:"14px 16px",borderBottom:`1px solid ${G.border}`,position:"sticky",top:0,zIndex:10 };
  const sNav = { position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:480,background:G.mid,borderTop:`1px solid ${G.border}`,display:"flex",zIndex:50 };
  const sNavBtn = (a) => ({ flex:1,padding:"10px 0 7px",background:"none",border:"none",cursor:"pointer",color:a?G.bright:G.muted,display:"flex",flexDirection:"column",alignItems:"center",gap:3,fontSize:10,fontWeight:a?700:500 });
  const sCard = { background:G.card,border:`1px solid ${G.border}`,borderRadius:14,padding:16,marginBottom:10 };
  const sSection = { padding:"12px 14px 0" };

  if (loading) return (
    <div style={{ ...sApp,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",minHeight:"100vh" }}>
      <div style={{ fontSize:40,marginBottom:16 }}>🏪</div>
      <div style={{ color:G.bright,fontSize:18,fontWeight:700,marginBottom:8 }}>Jen's Mini Mart</div>
      <div style={{ display:"flex",alignItems:"center",gap:8,color:G.muted,fontSize:13 }}><Icon name="cloud" size={16} color={G.muted}/> Connecting to cloud...</div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      <div style={{ marginTop:20,width:24,height:24,border:`2px solid ${G.border}`,borderTop:`2px solid ${G.bright}`,borderRadius:"50%",animation:"spin 0.8s linear infinite" }}/>
    </div>
  );

  // ─── POS TAB ─────────────────────────────────────────────────────────────
  const renderPOSTab = () => {
    const search = posSearch;
    const setSearch = setPosSearch;
    const filteredProds = search.trim().length > 0
      ? products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()))
      : [];
    const handleTap = (p) => {
      if (p.is_timbang) { setTimbangModal(p); setTimbangQty(""); setSearch(""); }
      else { setQtyModal(p); setQtyInput("1"); setSearch(""); }
    };
    return (
      <div style={{ display:"flex",flexDirection:"column",height:"calc(100vh - 68px)",overflow:"hidden" }}>
        {/* Header */}
        <div style={{ ...sHeader,flexShrink:0 }}>
          <div style={{ display:"flex",alignItems:"center",gap:10,marginBottom:10 }}>
            <img src="/icon.png" alt="Jen's Mini Mart" style={{ width:42,height:42,borderRadius:10,objectFit:"cover",flexShrink:0 }}/>
            <div style={{ flex:1 }}>
              <div style={{ fontWeight:800,fontSize:18,color:G.text,letterSpacing:-0.5 }}>Jen's Mini Mart</div>
              <div style={{ color:G.muted,fontSize:11,display:"flex",alignItems:"center",gap:4 }}>
                <Icon name="cloud" size={10} color={G.bright}/>
                <span style={{ color:G.bright }}>Cloud Sync ON</span>
                {" · "}{new Date().toLocaleDateString("en-PH",{month:"short",day:"numeric",year:"numeric"})}
              </div>
            </div>
            <button onClick={()=>setScanning(true)} style={{ background:G.green,border:"none",borderRadius:12,padding:"9px 14px",cursor:"pointer",display:"flex",alignItems:"center",gap:6,color:G.white,fontWeight:700,fontSize:13,flexShrink:0 }}>
              <Icon name="camera" size={17} color={G.white}/> Scan
            </button>
          </div>
          <div style={{ position:"relative" }}>
            <div style={{ position:"absolute",left:12,top:"50%",transform:"translateY(-50%)",pointerEvents:"none" }}><Icon name="search" size={16} color={G.muted}/></div>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search product by name..."
              style={{ width:"100%",background:G.dark,border:`1.5px solid ${search?G.bright:G.border}`,borderRadius:10,padding:"10px 12px 10px 36px",color:G.text,fontSize:14,outline:"none",boxSizing:"border-box" }}/>
            {search && <button onClick={()=>setSearch("")} style={{ position:"absolute",right:10,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",padding:2 }}><Icon name="x" size={15} color={G.muted}/></button>}
          </div>
        </div>

        {/* Products Grid — shows only when searching */}
        {search.trim().length > 0 && (
          <div style={{ flexShrink:0,borderBottom:`1px solid ${G.border}`,background:G.card,padding:"8px 10px",maxHeight:220,overflowY:"auto" }}>
            {filteredProds.length === 0 ? (
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",padding:"6px 4px" }}>
                <span style={{ color:G.muted,fontSize:13 }}>"{search}" not found</span>
                <Btn onClick={()=>{ setNewProductModal("MANUAL-"+Date.now()); setNewProd({name:search,price:"",category:"Others"}); setSearch(""); }} color={G.green} small>
                  <Icon name="plus" size={13} color={G.white}/> Add
                </Btn>
              </div>
            ) : (
              <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:7 }}>
                {filteredProds.map(p=>(
                  <button key={p.id} onClick={()=>handleTap(p)}
                    style={{ background:p.is_timbang?`${G.orange}18`:G.mid,border:`1.5px solid ${p.is_timbang?`${G.orange}55`:G.border}`,borderRadius:10,padding:"9px 11px",cursor:"pointer",display:"flex",flexDirection:"column",gap:3,textAlign:"left" }}>
                    <div style={{ display:"flex",alignItems:"center",gap:4 }}>
                      {p.is_timbang && <span style={{ fontSize:12 }}>⚖️</span>}
                      <span style={{ color:G.text,fontWeight:600,fontSize:12,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:120 }}>{p.name}</span>
                    </div>
                    <span style={{ color:p.is_timbang?G.orange:G.bright,fontWeight:800,fontSize:13 }}>{fmt(p.price)}{p.is_timbang?"/kg":""}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div ref={cartScrollRef} style={{ flex:1,overflowY:"auto",padding:"10px 14px 0" }}>
          {cart.length === 0 ? (
            <div style={{ textAlign:"center",padding:"40px 20px",color:G.muted }}>
              <div style={{ marginBottom:12,opacity:0.4 }}><Icon name="cart" size={56} color={G.muted}/></div>
              <div style={{ fontSize:15,fontWeight:700 }}>Cart is empty</div>
              <div style={{ fontSize:13,marginTop:4,color:`${G.muted}77` }}>Scan a barcode or search by name above</div>
            </div>
          ) : (
            <>
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8 }}>
                <span style={{ color:G.muted,fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1 }}>{cart.length} item{cart.length!==1?"s":""} · {cart.reduce((s,i)=>s+i.qty,0)} pcs</span>
                <div style={{ display:"flex",alignItems:"center",gap:8 }}>
                  <button onClick={()=>setChargeModal(true)} style={{ background:`${G.blue}22`,border:`1px solid ${G.blue}44`,borderRadius:7,padding:"3px 9px",cursor:"pointer",color:G.blue,fontSize:12,fontWeight:700,display:"flex",alignItems:"center",gap:4 }}>
                    <Icon name="plus" size={12} color={G.blue}/> Add Charge
                  </button>
                  <button onClick={()=>setCart([])} style={{ background:"none",border:"none",cursor:"pointer",color:G.red,fontSize:12,fontWeight:600,display:"flex",alignItems:"center",gap:4 }}><Icon name="trash" size={12} color={G.red}/> Clear all</button>
                </div>
              </div>
              {cart.map(item=>(
                <div key={item.barcode} style={{ ...sCard,padding:"12px 14px" }}>
                  <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8 }}>
                    <div style={{ flex:1 }}>
                      <div style={{ color:G.text,fontWeight:700,fontSize:15 }}>{item.label || item.name}</div>
                      {!item.label && <div style={{ color:G.muted,fontSize:11,fontFamily:"monospace",marginTop:1 }}>{item.barcode}</div>}
                    </div>
                    <div style={{ color:G.bright,fontWeight:800,fontSize:16,minWidth:80,textAlign:"right" }}>{fmt(item.price * item.qty)}</div>
                  </div>
                  <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center" }}>
                    <span style={{ color:G.muted,fontSize:12 }}>{item.label ? `${fmt(item.price)} total` : `${fmt(item.price)} each`}</span>
                    <div style={{ display:"flex",alignItems:"center",gap:6 }}>
                      {!item.label && <>
                        <button onClick={()=>updateQty(item.barcode,-1)} style={{ background:G.mid,border:`1px solid ${G.border}`,borderRadius:7,width:30,height:30,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center" }}><Icon name="minus" size={13} color={G.text}/></button>
                        <span style={{ color:G.text,fontWeight:800,fontSize:16,minWidth:22,textAlign:"center" }}>{item.qty}</span>
                        <button onClick={()=>updateQty(item.barcode,1)} style={{ background:G.green,border:"none",borderRadius:7,width:30,height:30,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center" }}><Icon name="plus" size={13} color={G.white}/></button>
                      </>}
                      <button onClick={()=>setCart(prev=>prev.filter(i=>i.barcode!==item.barcode))} style={{ background:"rgba(239,83,80,0.12)",border:"none",borderRadius:7,width:30,height:30,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",marginLeft:item.label?0:4 }}><Icon name="trash" size={13} color={G.red}/></button>
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
        <div style={{ flexShrink:0,borderTop:`2px solid ${G.border}`,background:G.mid,padding:14 }}>

          <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12 }}>
            <div>
              <div style={{ color:G.muted,fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1 }}>Total</div>
              <div style={{ color:G.bright,fontSize:36,fontWeight:900,letterSpacing:-2,lineHeight:1 }}>{fmt(cartTotal)}</div>
            </div>
            <div style={{ textAlign:"right" }}>
              <div style={{ color:G.muted,fontSize:11 }}>Items</div>
              <div style={{ color:G.text,fontSize:22,fontWeight:800 }}>{cart.reduce((s,i)=>s+i.qty,0)}</div>
            </div>
          </div>
          <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:10 }}>
            <Btn onClick={()=>{ if(cart.length) setPaymentModal(true); }} color={G.green} disabled={cart.length===0||syncing} style={{ borderRadius:10,fontSize:14 }}>
              <Icon name="cash" size={16} color={G.white}/> Cash
            </Btn>
            <Btn onClick={()=>{ if(cart.length) setUtangModal(true); }} color={G.orange} disabled={cart.length===0||syncing} style={{ borderRadius:10,fontSize:14 }}>
              <Icon name="utang" size={16} color={G.white}/> Utang
            </Btn>
          </div>
        </div>
      </div>
    );
  };

  // ─── HOME TAB ─────────────────────────────────────────────────────────────
  const HomeTab = () => (
    <div>
      <div style={sHeader}>
        <div style={{ display:"flex",alignItems:"center",gap:10,marginBottom:12 }}>
          <img src="/icon.png" alt="Jen's Mini Mart" style={{ width:44,height:44,borderRadius:10,objectFit:"cover" }}/>
          <div style={{ flex:1 }}>
            <div style={{ fontWeight:800,fontSize:19,color:G.text }}>Jen's Mini Mart</div>
            <div style={{ color:G.muted,fontSize:12 }}>{new Date().toLocaleDateString("en-PH",{weekday:"long",month:"long",day:"numeric"})}</div>
          </div>
          <button onClick={loadData} style={{ background:G.card,border:`1px solid ${G.border}`,borderRadius:8,padding:"7px 10px",cursor:"pointer",display:"flex",alignItems:"center",gap:5,color:G.muted,fontSize:12 }}>
            <Icon name="refresh" size={13} color={G.muted}/> Sync
          </button>
        </div>
        <div style={{ background:`${G.bright}15`,border:`1px solid ${G.bright}30`,borderRadius:10,padding:"8px 12px",display:"flex",alignItems:"center",gap:8 }}>
          <Icon name="cloud" size={14} color={G.bright}/>
          <span style={{ color:G.bright,fontSize:12,fontWeight:600 }}>Cloud Sync Active — Data shared across all devices</span>
        </div>
      </div>
      <div style={sSection}>
        <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:12 }}>
          {[
            { label:"Today's Sales",val:fmt(todaySales),icon:"chart",color:G.bright },
            { label:"Total Utang",val:fmt(totalDebt),icon:"utang",color:G.orange },
            { label:"Customers w/ Utang",val:debts.length,icon:"user",color:G.accent },
            { label:"Products",val:products.length,icon:"box",color:G.light },
          ].map((stat,i)=>(
            <div key={i} style={{ ...sCard,marginBottom:0,display:"flex",flexDirection:"column",gap:4 }}>
              <div style={{ background:`${stat.color}22`,borderRadius:8,padding:7,display:"flex",width:"fit-content" }}><Icon name={stat.icon} size={16} color={stat.color}/></div>
              <div style={{ color:stat.color,fontSize:22,fontWeight:800,letterSpacing:-1,marginTop:4 }}>{stat.val}</div>
              <div style={{ color:G.muted,fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:0.5 }}>{stat.label}</div>
            </div>
          ))}
        </div>
        <div style={{ ...sCard,marginBottom:12 }}>
          <div style={{ color:G.muted,fontSize:11,fontWeight:700,letterSpacing:1,textTransform:"uppercase",marginBottom:12 }}>Quick Actions</div>
          <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:8 }}>
            <Btn onClick={()=>setTab("pos")} color={G.green} style={{ borderRadius:10,fontSize:14 }}><Icon name="cart" size={16} color={G.white}/> Open POS</Btn>
            <Btn onClick={()=>setTab("utang")} color={G.mid} style={{ border:`1px solid ${G.border}`,borderRadius:10,fontSize:14 }}><Icon name="utang" size={16} color={G.orange}/> Utang</Btn>
            <Btn onClick={()=>setTab("products")} color={G.mid} style={{ border:`1px solid ${G.border}`,borderRadius:10,fontSize:14 }}><Icon name="box" size={16} color={G.accent}/> Products</Btn>
            <Btn onClick={()=>setTab("admin")} color={G.mid} style={{ border:`1px solid ${G.blue}55`,borderRadius:10,fontSize:14 }}><Icon name="admin" size={16} color={G.blue}/> Admin</Btn>
          </div>
        </div>
        {sales.length > 0 && (
          <div style={sCard}>
            <div style={{ color:G.muted,fontSize:11,fontWeight:700,letterSpacing:1,textTransform:"uppercase",marginBottom:10 }}>Recent Transactions</div>
            {sales.slice(0,5).map(sale=>(
              <div key={sale.id} style={{ display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:`1px solid ${G.border}` }}>
                <div>
                  <div style={{ color:G.text,fontSize:13,fontWeight:600 }}>{sale.items.map(i=>i.name).join(", ").slice(0,28)}{sale.items.map(i=>i.name).join("").length>28?"...":""}</div>
                  <div style={{ color:G.muted,fontSize:11,marginTop:2 }}>{new Date(sale.date).toLocaleTimeString("en-PH",{hour:"2-digit",minute:"2-digit"})}</div>
                </div>
                <div style={{ textAlign:"right" }}>
                  <div style={{ color:sale.type==="utang"?G.orange:G.bright,fontWeight:700,fontSize:14 }}>{fmt(sale.total)}</div>
                  <div style={{ color:G.muted,fontSize:10,textTransform:"uppercase" }}>{sale.type}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  // ─── PRODUCTS TAB ─────────────────────────────────────────────────────────
  const ProductsTab = () => {
    const [search, setSearch] = useState("");
    const filtered = products.filter(p=>p.name.toLowerCase().includes(search.toLowerCase()));
    return (
      <div>
        <div style={sHeader}>
          <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12 }}>
            <div style={{ fontWeight:700,fontSize:18,color:G.text }}>Products <span style={{ color:G.muted,fontSize:14,fontWeight:500 }}>({products.length})</span></div>
            <Btn onClick={()=>{setNewProductModal("MANUAL-"+Date.now());setNewProd({name:"",price:"",category:"Others"});}} color={G.green} small>
              <Icon name="plus" size={14} color={G.white}/> Add
            </Btn>
          </div>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search..."
            style={{ width:"100%",background:G.dark,border:`1.5px solid ${G.border}`,borderRadius:10,padding:"9px 14px",color:G.text,fontSize:14,outline:"none",boxSizing:"border-box" }}/>
        </div>
        <div style={sSection}>
          {filtered.length===0 ? (
            <div style={{ textAlign:"center",padding:"50px 20px",color:G.muted }}>
              <Icon name="box" size={48} color={G.border}/>
              <div style={{ marginTop:12,fontSize:15,fontWeight:600 }}>No products yet</div>
              <div style={{ fontSize:13,marginTop:4 }}>Scan a barcode or add manually</div>
            </div>
          ) : filtered.map(p=>(
            <div key={p.id} style={{ ...sCard,display:"flex",justifyContent:"space-between",alignItems:"center" }}>
              <div style={{ flex:1 }}>
                <div style={{ display:"flex",alignItems:"center",gap:6,flexWrap:"wrap" }}>
                  <div style={{ color:G.text,fontWeight:700,fontSize:15 }}>{p.name}</div>
                  {p.is_timbang && <span style={{ fontSize:12,background:`${G.orange}22`,color:G.orange,borderRadius:6,padding:"1px 6px",fontWeight:700 }}>⚖️ /kilo</span>}
                  {p.category && <span style={{ fontSize:10,background:`${G.blue}22`,color:G.blue,borderRadius:6,padding:"1px 6px",fontWeight:600 }}>{p.category}</span>}
                </div>
                <div style={{ color:G.muted,fontSize:11,fontFamily:"monospace",marginTop:2 }}>{p.barcode}</div>
              </div>
              <div style={{ display:"flex",alignItems:"center",gap:8 }}>
                <div style={{ color:G.bright,fontWeight:700,fontSize:16,minWidth:70,textAlign:"right" }}>{fmt(p.price)}{p.is_timbang && <span style={{ color:G.orange,fontSize:11 }}>/kg</span>}</div>
                <button onClick={()=>setEditProductModal(p)} style={{ background:G.mid,border:`1px solid ${G.border}`,borderRadius:8,padding:"6px 8px",cursor:"pointer",display:"flex" }}><Icon name="edit" size={14} color={G.muted}/></button>
                <button onClick={()=>deleteProduct(p.id)} style={{ background:"rgba(239,83,80,0.1)",border:"none",borderRadius:8,padding:"6px 8px",cursor:"pointer",display:"flex" }}><Icon name="trash" size={14} color={G.red}/></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // ─── UTANG TAB ────────────────────────────────────────────────────────────
  const UtangTab = () => {
    const [search, setSearch] = useState("");
    const [activeView, setActiveView] = useState("debts"); // "debts" | "creditlist"
    const filtered = debts.filter(d => d.name.toLowerCase().includes(search.toLowerCase()));
    const filteredCredit = creditCustomers.filter(c => c.name.toLowerCase().includes(search.toLowerCase()));

    return (
      <div>
        <div style={sHeader}>
          <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8 }}>
            <div style={{ fontWeight:700,fontSize:18,color:G.text }}>Utang</div>
            {activeView==="debts"
              ? <div style={{ color:G.muted,fontSize:13 }}>Balance: <span style={{ color:G.orange,fontWeight:700 }}>{fmt(totalDebt)}</span></div>
              : <button onClick={()=>setCreditMgmtModal(true)} style={{ background:G.green,border:"none",borderRadius:10,padding:"7px 13px",cursor:"pointer",display:"flex",alignItems:"center",gap:6,color:G.white,fontWeight:700,fontSize:12 }}>
                  <Icon name="plus" size={14} color={G.white}/> Add
                </button>
            }
          </div>
          {/* Toggle */}
          <div style={{ display:"flex",gap:6,marginBottom:8 }}>
            {[{id:"creditlist",label:"📋 Credit List",count:creditCustomers.length},{id:"debts",label:"💸 Debts",count:debts.length}].map(v=>(
              <button key={v.id} onClick={()=>{setActiveView(v.id);setSearch("");}}
                style={{ flex:1,background:activeView===v.id?(v.id==="creditlist"?G.green:G.orange):"transparent",border:`1px solid ${activeView===v.id?(v.id==="creditlist"?G.bright:G.orange):G.border}`,borderRadius:8,padding:"7px 0",color:activeView===v.id?G.white:G.muted,fontSize:12,fontWeight:700,cursor:"pointer" }}>
                {v.label} <span style={{ opacity:0.7,fontSize:11 }}>({v.count})</span>
              </button>
            ))}
          </div>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder={activeView==="creditlist"?"Search credit list...":"Search debtor name..."}
            style={{ width:"100%",background:G.dark,border:`1.5px solid ${G.border}`,borderRadius:10,padding:"9px 14px",color:G.text,fontSize:14,outline:"none",boxSizing:"border-box" }}/>
        </div>

        <div style={sSection}>

          {/* ── CREDIT LIST VIEW ────────────────────────────────────────── */}
          {activeView==="creditlist" && (
            <>
              {/* Info card */}
              <div style={{ background:`${G.green}11`,border:`1px solid ${G.green}33`,borderRadius:12,padding:"10px 14px",marginBottom:12,display:"flex",alignItems:"flex-start",gap:10 }}>
                <span style={{ fontSize:18,flexShrink:0 }}>📒</span>
                <div style={{ fontSize:12,color:G.muted,lineHeight:1.6 }}>
                  <span style={{ color:G.bright,fontWeight:700 }}>Kini ang notebook sa utang.</span><br/>
                  I-lista daan ang ngalan sa customer diri para maka-proceed sa utang sa POS. Kung wala sa lista, dili pwede mag-utang.
                </div>
              </div>

              {creditCustomers.length===0 ? (
                <div style={{ textAlign:"center",padding:"50px 20px",color:G.muted }}>
                  <div style={{ fontSize:40,marginBottom:12,opacity:0.5 }}>📒</div>
                  <div style={{ fontSize:15,fontWeight:600,marginBottom:6 }}>Walay credit list pa</div>
                  <div style={{ fontSize:12,marginBottom:16 }}>I-add ang mga customer nga pwede mag-utang</div>
                  <Btn onClick={()=>setCreditMgmtModal(true)} color={G.green} small><Icon name="plus" size={14} color={G.white}/> Add sa Credit List</Btn>
                </div>
              ) : filteredCredit.length===0 ? (
                <div style={{ textAlign:"center",padding:"30px 20px",color:G.muted,fontSize:14 }}>Walay match para "{search}"</div>
              ) : filteredCredit.map((c,i)=>{
                const debtRecord = debts.find(d=>d.name.toLowerCase()===c.name.toLowerCase());
                return (
                  <div key={c.id} style={{ ...sCard,display:"flex",alignItems:"center",gap:12 }}>
                    <div style={{ background:`${G.green}22`,borderRadius:20,width:40,height:40,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontWeight:900,fontSize:16,color:G.bright }}>
                      {c.name.charAt(0).toUpperCase()}
                    </div>
                    <div style={{ flex:1,minWidth:0 }}>
                      <div style={{ color:G.text,fontWeight:700,fontSize:15 }}>{c.name}</div>
                      <div style={{ display:"flex",alignItems:"center",gap:8,flexWrap:"wrap" }}>
                        {c.notes && <span style={{ color:G.muted,fontSize:11 }}>{c.notes}</span>}
                        {debtRecord && <span style={{ background:`${G.orange}22`,color:G.orange,fontSize:10,fontWeight:700,padding:"1px 7px",borderRadius:10 }}>Utang: {fmt(debtRecord.balance)}</span>}
                        {!debtRecord && <span style={{ background:`${G.bright}18`,color:G.bright,fontSize:10,fontWeight:700,padding:"1px 7px",borderRadius:10 }}>Bayad na</span>}
                      </div>
                    </div>
                    <button onClick={()=>removeCreditCustomer(c.id,c.name)}
                      style={{ background:"rgba(239,83,80,0.1)",border:"none",borderRadius:8,padding:"7px 9px",cursor:"pointer",display:"flex",flexShrink:0 }}>
                      <Icon name="trash" size={14} color={G.red}/>
                    </button>
                  </div>
                );
              })}
            </>
          )}

          {/* ── DEBTS VIEW ────────────────────────────────────────────────── */}
          {activeView==="debts" && (
            <>
              {debts.length===0 ? (
                <div style={{ textAlign:"center",padding:"50px 20px",color:G.muted }}>
                  <Icon name="utang" size={48} color={G.border}/>
                  <div style={{ marginTop:12,fontSize:15,fontWeight:600 }}>No utang records</div>
                </div>
              ) : filtered.length===0 ? (
                <div style={{ textAlign:"center",padding:"40px 20px",color:G.muted,fontSize:14 }}>No match for "{search}"</div>
              ) : filtered.map(d=>(
                <div key={d.id} style={sCard}>
                  <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10 }}>
                    <div style={{ display:"flex",alignItems:"center",gap:10,flex:1,minWidth:0 }}>
                      <div style={{ background:`${G.orange}22`,borderRadius:20,width:40,height:40,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}><Icon name="user" size={18} color={G.orange}/></div>
                      <div style={{ minWidth:0 }}>
                        <div style={{ display:"flex",alignItems:"center",gap:6 }}>
                          <div style={{ color:G.text,fontWeight:700,fontSize:15,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{d.name}</div>
                          <button onClick={()=>{setEditDebtModal(d);setEditDebtName(d.name);}} style={{ background:G.mid,border:`1px solid ${G.border}`,borderRadius:6,padding:"3px 6px",cursor:"pointer",display:"flex",flexShrink:0 }}><Icon name="edit" size={12} color={G.muted}/></button>
                        </div>
                        <div style={{ color:G.muted,fontSize:11 }}>{(d.history||[]).length} purchase{(d.history||[]).length!==1?"s":""}</div>
                      </div>
                    </div>
                    <div style={{ textAlign:"right",flexShrink:0,marginLeft:8 }}>
                      <div style={{ color:G.orange,fontWeight:800,fontSize:18 }}>{fmt(d.balance)}</div>
                      <div style={{ color:G.muted,fontSize:10,textTransform:"uppercase" }}>UNPAID</div>
                    </div>
                  </div>
                  <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:8 }}>
                    <Btn onClick={()=>{setDebtPayModal(d);setPayAmount("");}} color={G.green} small><Icon name="pay" size={13} color={G.white}/> Pay</Btn>
                    <Btn onClick={()=>setDebtHistModal(d)} color={G.mid} small style={{ border:`1px solid ${G.border}` }}><Icon name="history" size={13} color={G.muted}/> History</Btn>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    );
  };

  // ─── SALES TAB ────────────────────────────────────────────────────────────
  const SalesTab = () => {
    const totalCash = sales.filter(s=>s.type==="cash").reduce((s,r)=>s+Number(r.total),0);
    const totalUtang = sales.filter(s=>s.type==="utang").reduce((s,r)=>s+Number(r.total),0);
    return (
      <div>
        <div style={sHeader}>
          <div style={{ fontWeight:700,fontSize:18,color:G.text }}>Sales History</div>
        </div>
        <div style={sSection}>
          <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:12 }}>
            {[
              { label:"All Sales",val:fmt(sales.reduce((s,r)=>s+Number(r.total),0)),color:G.bright },
              { label:"Cash",val:fmt(totalCash),color:G.light },
              { label:"Utang",val:fmt(totalUtang),color:G.orange },
            ].map((s,i)=>(
              <div key={i} style={{ background:G.card,border:`1px solid ${G.border}`,borderRadius:12,padding:12 }}>
                <div style={{ color:s.color,fontWeight:800,fontSize:15,letterSpacing:-0.5 }}>{s.val}</div>
                <div style={{ color:G.muted,fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,marginTop:3 }}>{s.label}</div>
              </div>
            ))}
          </div>
          {sales.length===0 ? (
            <div style={{ textAlign:"center",padding:"50px 20px",color:G.muted }}><Icon name="chart" size={48} color={G.border}/><div style={{ marginTop:12,fontSize:15,fontWeight:600 }}>No sales yet</div></div>
          ) : sales.map(sale=>(
            <div key={sale.id} style={sCard}>
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:6 }}>
                <div>
                  <div style={{ color:G.text,fontWeight:700,fontSize:13 }}>{sale.items.map(i=>`${i.name} ×${i.qty}`).join(", ").slice(0,40)}{sale.items.length>2?"...":""}</div>
                  <div style={{ color:G.muted,fontSize:11,marginTop:2 }}>{new Date(sale.date).toLocaleString("en-PH",{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})}</div>
                </div>
                <div style={{ textAlign:"right" }}>
                  <div style={{ color:sale.type==="utang"?G.orange:G.bright,fontWeight:800,fontSize:15 }}>{fmt(sale.total)}</div>
                  <div style={{ background:sale.type==="utang"?`${G.orange}22`:`${G.bright}22`,color:sale.type==="utang"?G.orange:G.bright,fontSize:10,fontWeight:700,padding:"2px 7px",borderRadius:20,marginTop:2,textTransform:"uppercase" }}>{sale.type}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // ─── ADMIN TAB ────────────────────────────────────────────────────────────
  const AdminTab = () => {
    const [activeSection, setActiveSection] = useState("overview");

    // Department stats — group products by category
    const deptStats = CATEGORIES.map(cat => {
      const catProds = products.filter(p => (p.category || "Others") === cat);
      const catSales = sales.flatMap(s => s.items.filter(item => {
        const prod = products.find(p => p.barcode === item.barcode || p.name === item.name);
        return (prod?.category || "Others") === cat;
      }));
      const revenue = catSales.reduce((sum, item) => sum + (item.price * item.qty), 0);
      return { cat, count: catProds.length, revenue };
    }).filter(d => d.count > 0 || d.revenue > 0).sort((a,b) => b.revenue - a.revenue);

    // Today sales
    const today = new Date().toISOString().slice(0,10);
    const todaySalesList = sales.filter(s => s.date?.startsWith(today));
    const todayRevenue = todaySalesList.reduce((s,r) => s+Number(r.total), 0);
    const todayCash = todaySalesList.filter(s=>s.type==="cash").reduce((s,r)=>s+Number(r.total),0);
    const todayUtang = todaySalesList.filter(s=>s.type==="utang").reduce((s,r)=>s+Number(r.total),0);

    // Top products by frequency in sales
    const productFreq = {};
    sales.forEach(s => s.items.forEach(item => {
      const key = item.name;
      productFreq[key] = (productFreq[key] || 0) + (item.qty || 1);
    }));
    const topProducts = Object.entries(productFreq).sort((a,b)=>b[1]-a[1]).slice(0,5);

    // CSV exports
    const handleExportProducts = () => {
      exportCSV(`jen-products-${today}.csv`, [
        { label:"ID", key:"id" },
        { label:"Name", key:"name" },
        { label:"Barcode", key:"barcode" },
        { label:"Price", key:"price" },
        { label:"Category", value: r => r.category || "Others" },
        { label:"Type", value: r => r.is_timbang ? "Timbang/Kilo" : "Regular" },
        { label:"Created At", value: r => new Date(r.created_at).toLocaleString("en-PH") },
      ], products);
      showToast("📥 Products CSV exported!", G.blue);
    };

    const handleExportSales = () => {
      const rows = sales.map(s => ({
        ...s,
        items_list: s.items.map(i => `${i.name} x${i.qty}`).join("; "),
        date_local: new Date(s.date).toLocaleString("en-PH"),
      }));
      exportCSV(`jen-sales-${today}.csv`, [
        { label:"Sale ID", key:"id" },
        { label:"Items", key:"items_list" },
        { label:"Total", key:"total" },
        { label:"Type", key:"type" },
        { label:"Date", key:"date_local" },
      ], rows);
      showToast("📥 Sales CSV exported!", G.blue);
    };

    const handleExportDebts = () => {
      exportCSV(`jen-debts-${today}.csv`, [
        { label:"ID", key:"id" },
        { label:"Customer Name", key:"name" },
        { label:"Balance", key:"balance" },
        { label:"No. of Purchases", value: r => (r.history||[]).length },
        { label:"Created At", value: r => new Date(r.created_at).toLocaleString("en-PH") },
      ], debts);
      showToast("📥 Debts CSV exported!", G.blue);
    };

    const handleExportDebtHistory = () => {
      const rows = debts.flatMap(d =>
        (d.history||[]).map(h => ({
          customer: d.name,
          items_list: (h.items||[]).map(i=>`${i.name} x${i.qty}`).join("; "),
          total: h.total,
          date_local: new Date(h.date).toLocaleString("en-PH"),
        }))
      );
      exportCSV(`jen-debt-history-${today}.csv`, [
        { label:"Customer", key:"customer" },
        { label:"Items", key:"items_list" },
        { label:"Total", key:"total" },
        { label:"Date", key:"date_local" },
      ], rows);
      showToast("📥 Debt History CSV exported!", G.blue);
    };

    const secBtns = [
      { id:"overview", label:"Overview" },
      { id:"departments", label:"Departments" },
      { id:"export", label:"Export CSV" },
    ];

    return (
      <div>
        {/* Header */}
        <div style={{ ...sHeader }}>
          <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10 }}>
            <div style={{ display:"flex",alignItems:"center",gap:8 }}>
              <div style={{ background:`${G.blue}22`,borderRadius:8,padding:7,display:"flex" }}><Icon name="admin" size={18} color={G.blue}/></div>
              <div>
                <div style={{ fontWeight:800,fontSize:17,color:G.text }}>Admin Dashboard</div>
                <div style={{ color:G.muted,fontSize:11 }}>Real-time monitoring</div>
              </div>
            </div>
            {/* Realtime badge */}
            <div style={{ display:"flex",alignItems:"center",gap:5,background:realtimeStatus==="live"?`${G.bright}18`:`${G.red}18`,border:`1px solid ${realtimeStatus==="live"?G.bright:G.red}44`,borderRadius:20,padding:"4px 10px" }}>
              <div style={{ width:7,height:7,borderRadius:"50%",background:realtimeStatus==="live"?G.bright:realtimeStatus==="offline"?G.red:G.orange,animation:realtimeStatus==="live"?"pulse 1.5s infinite":"none" }}/>
              <span style={{ fontSize:11,fontWeight:700,color:realtimeStatus==="live"?G.bright:realtimeStatus==="offline"?G.red:G.orange }}>
                {realtimeStatus==="live"?"LIVE":realtimeStatus==="offline"?"OFFLINE":"CONNECTING"}
              </span>
            </div>
          </div>

          {/* Section tabs */}
          <div style={{ display:"flex",gap:6 }}>
            {secBtns.map(s=>(
              <button key={s.id} onClick={()=>setActiveSection(s.id)}
                style={{ flex:1,background:activeSection===s.id?G.blue:"transparent",border:`1px solid ${activeSection===s.id?G.blue:G.border}`,borderRadius:8,padding:"7px 0",color:activeSection===s.id?G.white:G.muted,fontSize:12,fontWeight:700,cursor:"pointer" }}>
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div style={sSection}>

          {/* OVERVIEW SECTION */}
          {activeSection === "overview" && (
            <>
              {/* Today stats */}
              <div style={{ marginBottom:10 }}>
                <div style={{ color:G.muted,fontSize:11,fontWeight:700,letterSpacing:1,textTransform:"uppercase",marginBottom:8 }}>Today's Performance</div>
                <div style={{ ...sCard,marginBottom:8,background:`${G.blue}0d`,border:`1px solid ${G.blue}44` }}>
                  <div style={{ color:G.muted,fontSize:11 }}>Total Revenue Today</div>
                  <div style={{ color:G.blue,fontSize:32,fontWeight:900,letterSpacing:-1 }}>{fmt(todayRevenue)}</div>
                  <div style={{ display:"flex",gap:14,marginTop:4 }}>
                    <span style={{ color:G.bright,fontSize:12 }}>💵 Cash: {fmt(todayCash)}</span>
                    <span style={{ color:G.orange,fontSize:12 }}>📋 Utang: {fmt(todayUtang)}</span>
                  </div>
                </div>
                <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8 }}>
                  {[
                    { label:"Transactions", val:todaySalesList.length, color:G.bright },
                    { label:"Products", val:products.length, color:G.light },
                    { label:"Debtors", val:debts.length, color:G.orange },
                  ].map((s,i)=>(
                    <div key={i} style={{ background:G.card,border:`1px solid ${G.border}`,borderRadius:12,padding:"10px 12px" }}>
                      <div style={{ color:s.color,fontWeight:900,fontSize:20 }}>{s.val}</div>
                      <div style={{ color:G.muted,fontSize:10,fontWeight:700,textTransform:"uppercase",marginTop:2 }}>{s.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top-selling products */}
              <div style={{ marginBottom:10 }}>
                <div style={{ color:G.muted,fontSize:11,fontWeight:700,letterSpacing:1,textTransform:"uppercase",marginBottom:8 }}>🔥 Top Products</div>
                {topProducts.length === 0 ? (
                  <div style={{ ...sCard,textAlign:"center",color:G.muted,fontSize:13,padding:20 }}>No sales data yet</div>
                ) : topProducts.map(([name, qty], i) => (
                  <div key={name} style={{ ...sCard,padding:"10px 14px",display:"flex",alignItems:"center",gap:12,marginBottom:6 }}>
                    <div style={{ color:i===0?G.gold:G.muted,fontWeight:900,fontSize:16,minWidth:24,textAlign:"center" }}>{i+1}</div>
                    <div style={{ flex:1 }}>
                      <div style={{ color:G.text,fontWeight:700,fontSize:13 }}>{name}</div>
                    </div>
                    <div style={{ background:`${G.bright}22`,color:G.bright,fontSize:12,fontWeight:700,padding:"3px 10px",borderRadius:20 }}>{qty} sold</div>
                  </div>
                ))}
              </div>

              {/* Recent live activity */}
              <div style={{ marginBottom:10 }}>
                <div style={{ display:"flex",alignItems:"center",gap:6,marginBottom:8 }}>
                  <div style={{ color:G.muted,fontSize:11,fontWeight:700,letterSpacing:1,textTransform:"uppercase" }}>Live Activity</div>
                  <div style={{ width:6,height:6,borderRadius:"50%",background:realtimeStatus==="live"?G.bright:G.muted,animation:realtimeStatus==="live"?"pulse 1.5s infinite":"none" }}/>
                </div>
                {sales.slice(0,6).map(s=>(
                  <div key={s.id} style={{ ...sCard,padding:"9px 12px",marginBottom:6,display:"flex",justifyContent:"space-between",alignItems:"center" }}>
                    <div>
                      <div style={{ color:G.text,fontSize:12,fontWeight:600 }}>{s.items.map(i=>i.name).join(", ").slice(0,30)}</div>
                      <div style={{ color:G.muted,fontSize:10,marginTop:2 }}>{new Date(s.date).toLocaleString("en-PH",{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})}</div>
                    </div>
                    <div style={{ textAlign:"right" }}>
                      <div style={{ color:s.type==="utang"?G.orange:G.bright,fontWeight:800,fontSize:13 }}>{fmt(s.total)}</div>
                      <div style={{ color:G.muted,fontSize:10,textTransform:"uppercase" }}>{s.type}</div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* DEPARTMENTS SECTION */}
          {activeSection === "departments" && (
            <>
              <div style={{ color:G.muted,fontSize:11,fontWeight:700,letterSpacing:1,textTransform:"uppercase",marginBottom:8 }}>
                Departments ({deptStats.length} active)
              </div>
              {deptStats.length === 0 ? (
                <div style={{ ...sCard,textAlign:"center",color:G.muted,padding:30 }}>
                  <Icon name="tag" size={40} color={G.border}/>
                  <div style={{ marginTop:10,fontSize:14,fontWeight:600 }}>No departments yet</div>
                  <div style={{ fontSize:12,marginTop:4 }}>Add categories when creating products</div>
                </div>
              ) : deptStats.map((d, i) => {
                const allRevenue = deptStats.reduce((s,x)=>s+x.revenue,0);
                const pct = allRevenue > 0 ? Math.round((d.revenue / allRevenue) * 100) : 0;
                const catProds = products.filter(p => (p.category || "Others") === d.cat);
                return (
                  <div key={d.cat} style={{ ...sCard,marginBottom:8 }}>
                    <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8 }}>
                      <div style={{ display:"flex",alignItems:"center",gap:8 }}>
                        <div style={{ background:`${G.blue}22`,borderRadius:8,padding:7,display:"flex" }}><Icon name="tag" size={14} color={G.blue}/></div>
                        <div>
                          <div style={{ color:G.text,fontWeight:700,fontSize:14 }}>{d.cat}</div>
                          <div style={{ color:G.muted,fontSize:11 }}>{d.count} product{d.count!==1?"s":""}</div>
                        </div>
                      </div>
                      <div style={{ textAlign:"right" }}>
                        <div style={{ color:G.bright,fontWeight:800,fontSize:15 }}>{fmt(d.revenue)}</div>
                        <div style={{ color:G.muted,fontSize:10 }}>{pct}% of sales</div>
                      </div>
                    </div>
                    {/* Progress bar */}
                    <div style={{ background:G.mid,borderRadius:4,height:4,overflow:"hidden" }}>
                      <div style={{ height:"100%",width:`${pct}%`,background:`linear-gradient(90deg,${G.blue},${G.bright})`,borderRadius:4,transition:"width 0.5s" }}/>
                    </div>
                    {/* Products mini list */}
                    <div style={{ marginTop:8,display:"flex",flexWrap:"wrap",gap:4 }}>
                      {catProds.slice(0,6).map(p=>(
                        <span key={p.id} style={{ background:G.mid,border:`1px solid ${G.border}`,borderRadius:6,padding:"2px 8px",fontSize:11,color:G.muted }}>{p.name}</span>
                      ))}
                      {catProds.length > 6 && <span style={{ fontSize:11,color:G.muted,padding:"2px 4px" }}>+{catProds.length-6} more</span>}
                    </div>
                  </div>
                );
              })}
              {/* Uncategorized */}
              {(() => {
                const uncatProds = products.filter(p => !p.category || !CATEGORIES.includes(p.category));
                if (uncatProds.length === 0) return null;
                return (
                  <div style={{ ...sCard,border:`1px dashed ${G.border}`,background:"transparent" }}>
                    <div style={{ color:G.muted,fontWeight:700,fontSize:13,marginBottom:6 }}>⚠️ Uncategorized ({uncatProds.length})</div>
                    <div style={{ display:"flex",flexWrap:"wrap",gap:4 }}>
                      {uncatProds.map(p=>(
                        <span key={p.id} style={{ background:G.mid,borderRadius:6,padding:"2px 8px",fontSize:11,color:G.muted }}>{p.name}</span>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </>
          )}

          {/* EXPORT SECTION */}
          {activeSection === "export" && (
            <>
              <div style={{ color:G.muted,fontSize:11,fontWeight:700,letterSpacing:1,textTransform:"uppercase",marginBottom:8 }}>Export to CSV</div>
              <div style={{ ...sCard,marginBottom:8,background:`${G.blue}0d`,border:`1px solid ${G.blue}33` }}>
                <div style={{ display:"flex",alignItems:"center",gap:8,marginBottom:4 }}>
                  <Icon name="download" size={16} color={G.blue}/>
                  <span style={{ color:G.blue,fontWeight:700,fontSize:13 }}>CSV Data Export</span>
                </div>
                <div style={{ color:G.muted,fontSize:12 }}>
                  Downloads CSV files compatible with Excel, Google Sheets, or XAMPP/phpMyAdmin import.
                </div>
              </div>

              {[
                {
                  label: "Products",
                  desc: `${products.length} products with barcode, price, category`,
                  icon: "box",
                  color: G.light,
                  onExport: handleExportProducts,
                  filename: `jen-products-${today}.csv`,
                },
                {
                  label: "Sales History",
                  desc: `${sales.length} transactions (cash + utang)`,
                  icon: "chart",
                  color: G.bright,
                  onExport: handleExportSales,
                  filename: `jen-sales-${today}.csv`,
                },
                {
                  label: "Utang / Debts",
                  desc: `${debts.length} customers with outstanding balance`,
                  icon: "utang",
                  color: G.orange,
                  onExport: handleExportDebts,
                  filename: `jen-debts-${today}.csv`,
                },
                {
                  label: "Debt History",
                  desc: `All purchase records per customer`,
                  icon: "history",
                  color: G.purple,
                  onExport: handleExportDebtHistory,
                  filename: `jen-debt-history-${today}.csv`,
                },
              ].map((item,i)=>(
                <div key={i} style={{ ...sCard,marginBottom:8 }}>
                  <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center" }}>
                    <div style={{ display:"flex",alignItems:"center",gap:10 }}>
                      <div style={{ background:`${item.color}22`,borderRadius:8,padding:8,display:"flex" }}><Icon name={item.icon} size={16} color={item.color}/></div>
                      <div>
                        <div style={{ color:G.text,fontWeight:700,fontSize:14 }}>{item.label}</div>
                        <div style={{ color:G.muted,fontSize:11,marginTop:1 }}>{item.desc}</div>
                        <div style={{ color:`${G.muted}88`,fontSize:10,marginTop:1,fontFamily:"monospace" }}>{item.filename}</div>
                      </div>
                    </div>
                    <button onClick={item.onExport}
                      style={{ background:G.blue,border:"none",borderRadius:10,padding:"9px 14px",cursor:"pointer",display:"flex",alignItems:"center",gap:6,color:G.white,fontWeight:700,fontSize:12,flexShrink:0 }}>
                      <Icon name="download" size={14} color={G.white}/>
                      Export
                    </button>
                  </div>
                </div>
              ))}

              {/* Import note */}
              <div style={{ ...sCard,background:"transparent",border:`1px dashed ${G.border}`,marginBottom:8 }}>
                <div style={{ color:G.muted,fontSize:11,fontWeight:700,marginBottom:6 }}>📌 Para sa XAMPP / phpMyAdmin</div>
                <div style={{ color:`${G.muted}cc`,fontSize:11,lineHeight:1.6 }}>
                  1. I-open ang phpMyAdmin (localhost/phpmyadmin)<br/>
                  2. Pilia ang database → Import tab<br/>
                  3. I-upload ang CSV file<br/>
                  4. Set format: CSV, separator: comma<br/>
                  5. I-check ang "First line contains column names"
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    );
  };

  // ─── RENDER ───────────────────────────────────────────────────────────────
  return (
    <div style={sApp}>
      <style>{`
        *{box-sizing:border-box;margin:0;padding:0}
        body{background:#0a1a0d}
        input::placeholder{color:#4a7a4e}
        ::-webkit-scrollbar{width:3px}
        ::-webkit-scrollbar-thumb{background:#2a4a2e;border-radius:2px}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}
      `}</style>

      {toast && (
        <div style={{ position:"fixed",top:16,left:"50%",transform:"translateX(-50%)",zIndex:999,background:G.card,border:`1px solid ${toast.color}44`,borderRadius:12,padding:"10px 18px",color:toast.color,fontWeight:700,fontSize:13,whiteSpace:"nowrap",boxShadow:"0 4px 20px rgba(0,0,0,0.5)" }}>
          {toast.msg}
        </div>
      )}

      {syncing && (
        <div style={{ position:"fixed",top:0,left:0,right:0,height:2,background:`linear-gradient(90deg,${G.bright},${G.accent},${G.bright})`,backgroundSize:"200% 100%",animation:"shimmer 1s linear infinite",zIndex:999 }}/>
      )}

      {scanning && <ScannerView onScan={handleScan} onClose={()=>setScanning(false)}/>}

      {tab==="pos"      && renderPOSTab()}
      {tab==="home"     && <HomeTab/>}
      {tab==="products" && <ProductsTab/>}
      {tab==="utang"    && <UtangTab/>}
      {tab==="sales"    && <SalesTab/>}
      {tab==="admin"    && <AdminTab/>}

      <nav style={sNav}>
        {[
          {id:"pos",   icon:"cart",   label:"POS"},
          {id:"home",  icon:"home",   label:"Home"},
          {id:"products",icon:"box",  label:"Products"},
          {id:"utang", icon:"utang",  label:"Utang"},
          {id:"admin", icon:"admin",  label:"Admin"},
        ].map(t=>(
          <button key={t.id} onClick={()=>setTab(t.id)} style={sNavBtn(tab===t.id)}>
            <Icon name={t.icon} size={22} color={tab===t.id?(t.id==="admin"?G.blue:G.bright):G.muted}/>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      {/* TIMBANG MODAL */}
      {timbangModal && (() => {
        const FRACTIONS = [{label:"¼",val:0.25},{label:"½",val:0.5},{label:"¾",val:0.75},{label:"1",val:1},{label:"1¼",val:1.25},{label:"1½",val:1.5},{label:"1¾",val:1.75},{label:"2",val:2},{label:"2½",val:2.5},{label:"3",val:3}];
        const FRAC_MAP = {0.25:"¼",0.5:"½",0.75:"¾",1:"1",1.25:"1¼",1.5:"1½",1.75:"1¾",2:"2",2.5:"2½",3:"3"};
        const qty = parseFloat(timbangQty)||0;
        const computed = qty * timbangModal.price;
        const fracLabel = FRAC_MAP[qty] ? FRAC_MAP[qty]+" kilo" : qty+" kilo";
        return (
          <Modal open={!!timbangModal} onClose={()=>setTimbangModal(null)} title={timbangModal.name}>
            <div style={{ background:`${G.green}11`,border:`1px solid ${G.green}33`,borderRadius:12,padding:"12px 16px",marginBottom:16,textAlign:"center" }}>
              <div style={{ color:G.muted,fontSize:11,fontWeight:700,letterSpacing:1,textTransform:"uppercase",marginBottom:4 }}>Price per kilo</div>
              <div style={{ color:G.bright,fontSize:32,fontWeight:900,letterSpacing:-1 }}>{fmt(timbangModal.price)}<span style={{ fontSize:16,fontWeight:600,color:G.muted }}>/kg</span></div>
            </div>
            <div style={{ marginBottom:14 }}>
              <div style={{ color:G.muted,fontSize:11,fontWeight:700,letterSpacing:1,textTransform:"uppercase",marginBottom:10 }}>Quick select (kilo):</div>
              <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:10 }}>
                {FRACTIONS.map(f=>{
                  const isActive = parseFloat(timbangQty)===f.val;
                  return (
                    <button key={f.label} onClick={()=>setTimbangQty(String(f.val))}
                      style={{ background:isActive?G.green:G.mid,border:`1.5px solid ${isActive?G.bright:G.border}`,borderRadius:12,padding:"14px 0",color:isActive?G.white:G.text,fontWeight:800,fontSize:22,cursor:"pointer",textAlign:"center",boxShadow:isActive?`0 0 12px ${G.green}55`:"none" }}>
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div style={{ marginBottom:qty>0?12:14 }}>
              <div style={{ color:G.muted,fontSize:11,fontWeight:700,letterSpacing:1,textTransform:"uppercase",marginBottom:8 }}>Or type quantity (kilo)</div>
              <input type="number" value={timbangQty} onChange={e=>setTimbangQty(e.target.value)} placeholder="e.g. 0.391" inputMode="decimal"
                style={{ width:"100%",background:G.mid,border:`1.5px solid ${G.border}`,borderRadius:10,padding:"12px 14px",color:G.text,fontSize:16,outline:"none",boxSizing:"border-box" }}/>
            </div>
            {qty > 0 && (
              <div style={{ background:`${G.bright}11`,border:`1px solid ${G.bright}33`,borderRadius:12,padding:"10px 16px",textAlign:"center",marginBottom:14 }}>
                <div style={{ color:G.muted,fontSize:12 }}>{fracLabel} × {fmt(timbangModal.price)}/kg</div>
                <div style={{ color:G.bright,fontSize:28,fontWeight:900,letterSpacing:-1 }}>{fmt(computed)}</div>
              </div>
            )}
            <Btn onClick={()=>{ if(!qty)return; const label=`${timbangModal.name} (${fracLabel})`; addToCart(timbangModal,computed,label); showToast(`✅ ${label} added!`); setTimbangModal(null); setTimbangQty(""); }}
              color={qty?G.green:"#1e3a22"} full disabled={!qty} style={{ fontSize:16,padding:"15px 20px" }}>
              <Icon name="check" size={17} color={qty?G.white:G.muted}/>
              {qty > 0 ? `${fracLabel} — ${fmt(computed)}` : "Select quantity"}
            </Btn>
          </Modal>
        );
      })()}

      {/* NEW PRODUCT MODAL */}
      <Modal open={!!newProductModal} onClose={()=>setNewProductModal(null)} title="New Product">
        <div style={{ background:`${G.green}11`,border:`1px solid ${G.green}33`,borderRadius:10,padding:"9px 13px",marginBottom:14,fontFamily:"monospace",fontSize:12,color:G.muted }}>
          {newProductModal}
        </div>
        <Input label="Product Name" value={newProd.name} onChange={v=>setNewProd(p=>({...p,name:v}))} placeholder="e.g. Sardines 555" autoFocus/>
        <Input label={newProd.is_timbang ? "Price per kilo (₱)" : "Price (₱)"} value={newProd.price} onChange={v=>setNewProd(p=>({...p,price:v}))} type="number" placeholder="0.00"/>
        {/* Category select */}
        <div style={{ marginBottom:14 }}>
          <div style={{ color:G.muted,fontSize:11,marginBottom:6,fontWeight:700,letterSpacing:1,textTransform:"uppercase" }}>Department / Category</div>
          <select value={newProd.category||"Others"} onChange={e=>setNewProd(p=>({...p,category:e.target.value}))}
            style={{ width:"100%",background:G.mid,border:`1.5px solid ${G.border}`,borderRadius:10,padding:"11px 14px",color:G.text,fontSize:14,outline:"none",boxSizing:"border-box" }}>
            {CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <button onClick={()=>setNewProd(p=>({...p,is_timbang:!p.is_timbang}))}
          style={{ width:"100%",background:newProd.is_timbang?`${G.orange}22`:G.mid,border:`1.5px solid ${newProd.is_timbang?G.orange:G.border}`,borderRadius:10,padding:"11px 14px",color:newProd.is_timbang?G.orange:G.muted,fontWeight:700,fontSize:14,cursor:"pointer",marginBottom:14,textAlign:"left",display:"flex",alignItems:"center",gap:8 }}>
          <span style={{ fontSize:18 }}>{newProd.is_timbang?"⚖️":"📦"}</span>
          {newProd.is_timbang ? "Timbang Product (by kilo)" : "Regular Product (fixed price)"}
        </button>
        <Btn onClick={saveNewProduct} color={G.green} full disabled={!newProd.name||!newProd.price||syncing}>
          <Icon name="check" size={16} color={G.white}/> {syncing?"Saving...":"Save & Add to Cart"}
        </Btn>
      </Modal>

      {/* EDIT PRODUCT */}
      <Modal open={!!editProductModal} onClose={()=>setEditProductModal(null)} title="Edit Product">
        <Input label="Name" value={editForm.name||""} onChange={v=>setEditForm(f=>({...f,name:v}))} autoFocus/>
        <Input label={editForm.is_timbang ? "Price per kilo (₱)" : "Price (₱)"} value={editForm.price||""} onChange={v=>setEditForm(f=>({...f,price:v}))} type="number"/>
        <div style={{ marginBottom:14 }}>
          <div style={{ color:G.muted,fontSize:11,marginBottom:6,fontWeight:700,letterSpacing:1,textTransform:"uppercase" }}>Department / Category</div>
          <select value={editForm.category||"Others"} onChange={e=>setEditForm(f=>({...f,category:e.target.value}))}
            style={{ width:"100%",background:G.mid,border:`1.5px solid ${G.border}`,borderRadius:10,padding:"11px 14px",color:G.text,fontSize:14,outline:"none",boxSizing:"border-box" }}>
            {CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <button onClick={()=>setEditForm(f=>({...f,is_timbang:!f.is_timbang}))}
          style={{ width:"100%",background:editForm.is_timbang?`${G.orange}22`:G.mid,border:`1.5px solid ${editForm.is_timbang?G.orange:G.border}`,borderRadius:10,padding:"11px 14px",color:editForm.is_timbang?G.orange:G.muted,fontWeight:700,fontSize:14,cursor:"pointer",marginBottom:14,textAlign:"left",display:"flex",alignItems:"center",gap:8 }}>
          <span style={{ fontSize:18 }}>{editForm.is_timbang?"⚖️":"📦"}</span>
          {editForm.is_timbang ? "Timbang Product (by kilo)" : "Regular Product (fixed price)"}
        </button>
        <Btn onClick={saveEdit} color={G.green} full disabled={syncing}>
          <Icon name="check" size={16} color={G.white}/> {syncing?"Saving...":"Save"}
        </Btn>
      </Modal>

      {/* CASH PAYMENT */}
      <Modal open={paymentModal} onClose={()=>setPaymentModal(false)} title="Cash Payment">
        <div style={{ textAlign:"center",marginBottom:16 }}>
          <div style={{ color:G.muted,fontSize:12,marginBottom:4 }}>Total</div>
          <div style={{ color:G.bright,fontSize:40,fontWeight:900,letterSpacing:-2 }}>{fmt(cartTotal)}</div>
        </div>
        <Input label="Cash Received (₱)" value={cashInput} onChange={setCashInput} type="number" placeholder="0.00" autoFocus/>
        {cash>0 && cash>=cartTotal && (
          <div style={{ background:`${G.bright}11`,border:`1px solid ${G.bright}33`,borderRadius:12,padding:"12px 16px",textAlign:"center",marginBottom:14 }}>
            <div style={{ color:G.muted,fontSize:12 }}>Change</div>
            <div style={{ color:G.bright,fontSize:30,fontWeight:900 }}>{fmt(cash-cartTotal)}</div>
          </div>
        )}
        <Btn onClick={processCash} color={G.green} full disabled={cash<cartTotal||syncing}>
          <Icon name="check" size={16} color={G.white}/> {syncing?"Saving...":"Confirm Payment"}
        </Btn>
      </Modal>

      {/* UTANG MODAL — pick from Credit List OR quick-add inline */}
      <Modal open={utangModal} onClose={()=>{setUtangModal(false);setSelectedDebtor(null);setCreditSearch("");setNewCreditNotes("");}} title="Record as Utang">
        <div style={{ textAlign:"center",marginBottom:14 }}>
          <div style={{ color:G.orange,fontSize:34,fontWeight:900,letterSpacing:-1 }}>{fmt(cartTotal)}</div>
        </div>

        {/* Search / type name */}
        <div style={{ marginBottom:10 }}>
          <div style={{ color:G.muted,fontSize:11,fontWeight:700,letterSpacing:1,textTransform:"uppercase",marginBottom:6 }}>
            {creditCustomers.length===0 ? "Ngalan sa Customer" : "Search or Type Bag-ong Ngalan"}
          </div>
          <div style={{ position:"relative" }}>
            <div style={{ position:"absolute",left:12,top:"50%",transform:"translateY(-50%)",pointerEvents:"none" }}><Icon name="search" size={14} color={G.muted}/></div>
            <input value={creditSearch} onChange={e=>{setCreditSearch(e.target.value);setSelectedDebtor(null);}}
              placeholder="Type ngalan sa customer..." autoFocus
              style={{ width:"100%",background:G.mid,border:`1.5px solid ${selectedDebtor?G.orange:G.border}`,borderRadius:10,padding:"11px 12px 11px 34px",color:G.text,fontSize:14,outline:"none",boxSizing:"border-box" }}/>
            {creditSearch && <button onClick={()=>{setCreditSearch("");setSelectedDebtor(null);}} style={{ position:"absolute",right:10,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",padding:2 }}><Icon name="x" size={14} color={G.muted}/></button>}
          </div>
        </div>

        {/* Existing credit list matches */}
        {creditSearch.trim().length > 0 && (() => {
          const matches = creditCustomers.filter(c=>c.name.toLowerCase().includes(creditSearch.toLowerCase()));
          const exactMatch = creditCustomers.find(c=>c.name.toLowerCase()===creditSearch.trim().toLowerCase());
          return (
            <>
              {/* Show matching list */}
              {matches.length > 0 && !selectedDebtor && (
                <div style={{ background:G.dark,border:`1px solid ${G.border}`,borderRadius:12,overflow:"hidden",marginBottom:10,maxHeight:180,overflowY:"auto" }}>
                  {matches.map(c => {
                    const debtRecord = debts.find(d=>d.name.toLowerCase()===c.name.toLowerCase());
                    return (
                      <button key={c.id} onClick={()=>{setSelectedDebtor(c);setCreditSearch("");}}
                        style={{ width:"100%",background:"none",border:"none",borderBottom:`1px solid ${G.border}`,padding:"10px 14px",cursor:"pointer",display:"flex",justifyContent:"space-between",alignItems:"center",textAlign:"left" }}>
                        <div style={{ display:"flex",alignItems:"center",gap:10 }}>
                          <div style={{ background:`${G.green}22`,borderRadius:"50%",width:32,height:32,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontWeight:900,fontSize:13,color:G.bright }}>
                            {c.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div style={{ color:G.text,fontWeight:700,fontSize:14 }}>{c.name}</div>
                            {c.notes && <div style={{ color:G.muted,fontSize:11 }}>{c.notes}</div>}
                          </div>
                        </div>
                        {debtRecord
                          ? <div style={{ color:G.orange,fontSize:12,fontWeight:700 }}>{fmt(debtRecord.balance)}</div>
                          : <div style={{ color:G.bright,fontSize:11,fontWeight:600 }}>Bayad na</div>}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* No match OR new name — inline quick add */}
              {!exactMatch && !selectedDebtor && (
                <div style={{ background:`${G.green}11`,border:`1px solid ${G.green}33`,borderRadius:12,padding:"12px 14px",marginBottom:10 }}>
                  <div style={{ color:G.bright,fontWeight:700,fontSize:13,marginBottom:6 }}>
                    ➕ "{creditSearch.trim()}" — Bag-ong Customer
                  </div>
                  <div style={{ color:G.muted,fontSize:11,marginBottom:10 }}>Wala pa sa Credit List. I-add daan unya i-select awtomatiko.</div>
                  <Input label="Notes (optional)" value={newCreditNotes} onChange={setNewCreditNotes} placeholder="e.g. suki, neighbor..."/>
                  <Btn onClick={()=>addCreditCustomerAndSelect(creditSearch.trim(), newCreditNotes)} color={G.green} full disabled={!creditSearch.trim()||syncing}>
                    <Icon name="plus" size={15} color={G.white}/> {syncing?"Saving...":"Add sa Credit List & Select"}
                  </Btn>
                </div>
              )}
            </>
          );
        })()}

        {/* Empty state — no credit list yet, just show quick add inline */}
        {creditCustomers.length === 0 && creditSearch.trim().length === 0 && (
          <div style={{ background:`${G.green}11`,border:`1px solid ${G.green}33`,borderRadius:12,padding:"12px 14px",marginBottom:10 }}>
            <div style={{ color:G.muted,fontSize:12,marginBottom:4 }}>📒 Type ang ngalan sa customer sa taas para ma-add sa Credit List ug ma-select dayon.</div>
          </div>
        )}

        {/* Existing list (show when not searching) */}
        {creditCustomers.length > 0 && creditSearch.trim().length === 0 && !selectedDebtor && (
          <div style={{ background:G.dark,border:`1px solid ${G.border}`,borderRadius:12,overflow:"hidden",marginBottom:10,maxHeight:200,overflowY:"auto" }}>
            {creditCustomers.map(c => {
              const debtRecord = debts.find(d=>d.name.toLowerCase()===c.name.toLowerCase());
              return (
                <button key={c.id} onClick={()=>setSelectedDebtor(c)}
                  style={{ width:"100%",background:"none",border:"none",borderBottom:`1px solid ${G.border}`,padding:"10px 14px",cursor:"pointer",display:"flex",justifyContent:"space-between",alignItems:"center",textAlign:"left" }}>
                  <div style={{ display:"flex",alignItems:"center",gap:10 }}>
                    <div style={{ background:`${G.green}22`,borderRadius:"50%",width:32,height:32,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontWeight:900,fontSize:13,color:G.bright }}>
                      {c.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ color:G.text,fontWeight:700,fontSize:14 }}>{c.name}</div>
                      {c.notes && <div style={{ color:G.muted,fontSize:11 }}>{c.notes}</div>}
                    </div>
                  </div>
                  {debtRecord
                    ? <div style={{ color:G.orange,fontSize:12,fontWeight:700 }}>{fmt(debtRecord.balance)}</div>
                    : <div style={{ color:G.bright,fontSize:11,fontWeight:600 }}>Bayad na</div>}
                </button>
              );
            })}
          </div>
        )}

        {/* Selected customer summary */}
        {selectedDebtor && (
          <div style={{ background:`${G.orange}11`,border:`1px solid ${G.orange}44`,borderRadius:10,padding:"10px 14px",marginBottom:12,display:"flex",justifyContent:"space-between",alignItems:"center" }}>
            <div>
              <div style={{ color:G.orange,fontWeight:700,fontSize:14 }}>✓ {selectedDebtor.name}</div>
              {debts.find(d=>d.name.toLowerCase()===selectedDebtor.name.toLowerCase()) ? (
                <div style={{ color:G.muted,fontSize:11 }}>
                  Balance: {fmt(debts.find(d=>d.name.toLowerCase()===selectedDebtor.name.toLowerCase())?.balance)}
                  {" → "}{fmt((debts.find(d=>d.name.toLowerCase()===selectedDebtor.name.toLowerCase())?.balance||0)+cartTotal)}
                </div>
              ) : <div style={{ color:G.muted,fontSize:11 }}>Bag-ong debtor</div>}
            </div>
            <button onClick={()=>{setSelectedDebtor(null);}} style={{ background:"none",border:"none",cursor:"pointer" }}><Icon name="x" size={16} color={G.muted}/></button>
          </div>
        )}

        <Btn onClick={processUtang} color={G.orange} full disabled={!selectedDebtor||syncing}>
          <Icon name="utang" size={16} color={G.white}/> {syncing?"Saving...":selectedDebtor?`Confirm Utang — ${selectedDebtor.name}`:"Type ngalan unya i-select"}
        </Btn>
      </Modal>

      {/* PAY DEBT */}
      <Modal open={!!debtPayModal} onClose={()=>setDebtPayModal(null)} title={`Pay — ${debtPayModal?.name}`}>
        <div style={{ textAlign:"center",marginBottom:14 }}>
          <div style={{ color:G.muted,fontSize:12 }}>Balance</div>
          <div style={{ color:G.orange,fontSize:34,fontWeight:900,letterSpacing:-1 }}>{fmt(debtPayModal?.balance||0)}</div>
        </div>
        <Input label="Amount to Pay (₱)" value={payAmount} onChange={setPayAmount} type="number" placeholder="0.00" autoFocus/>
        {parseFloat(payAmount)>0 && (
          <div style={{ display:"flex",gap:10,marginBottom:12 }}>
            <div style={{ flex:1,background:`${G.bright}11`,border:`1px solid ${G.bright}33`,borderRadius:12,padding:"12px 10px",textAlign:"center" }}>
              <div style={{ color:G.muted,fontSize:11 }}>Remaining</div>
              <div style={{ color:parseFloat(payAmount)>=(debtPayModal?.balance||0)?G.bright:G.orange,fontSize:22,fontWeight:900 }}>
                {fmt(Math.max(0,(debtPayModal?.balance||0)-parseFloat(payAmount)))}
              </div>
            </div>
            {parseFloat(payAmount)>(debtPayModal?.balance||0) && (
              <div style={{ flex:1,background:`${G.green}18`,border:`1px solid ${G.green}44`,borderRadius:12,padding:"12px 10px",textAlign:"center" }}>
                <div style={{ color:G.muted,fontSize:11 }}>Sukli</div>
                <div style={{ color:G.bright,fontSize:22,fontWeight:900 }}>
                  {fmt(parseFloat(payAmount)-(debtPayModal?.balance||0))}
                </div>
              </div>
            )}
          </div>
        )}
        <Btn onClick={payDebt} color={G.green} full disabled={!parseFloat(payAmount)||syncing}>
          <Icon name="check" size={16} color={G.white}/> {syncing?"Saving...":"Confirm Payment"}
        </Btn>
      </Modal>

      {/* ADD CHARGE MODAL */}
      <Modal open={chargeModal} onClose={()=>{ setChargeModal(false); setChargeInput(""); setChargeName(""); }} title="Add Extra Charge">
        <div style={{ textAlign:"center",marginBottom:14,color:G.muted,fontSize:13 }}>
          Magdugmog ug extra charge sa cart (e.g. bag, packaging, etc.)
        </div>
        <Input label="Label (optional)" value={chargeName} onChange={setChargeName} placeholder="e.g. Candy, Bag, Packaging..."/>
        <Input label="Amount (₱)" value={chargeInput} onChange={setChargeInput} type="number" placeholder="10.00"/>
        <div style={{ display:"flex",gap:8,marginBottom:12,flexWrap:"wrap" }}>
          {[5,10,20,50].map(a=>(
            <button key={a} onClick={()=>setChargeInput(String(a))}
              style={{ flex:1,minWidth:50,background:chargeInput===String(a)?G.blue:`${G.blue}18`,border:`1px solid ${G.blue}44`,borderRadius:8,padding:"8px 0",cursor:"pointer",color:chargeInput===String(a)?G.white:G.blue,fontWeight:700,fontSize:14 }}>
              +₱{a}
            </button>
          ))}
        </div>
        <Btn onClick={()=>{ addCharge(); setChargeModal(false); setChargeInput(""); setChargeName(""); }} color={G.blue} full disabled={!parseFloat(chargeInput)||parseFloat(chargeInput)<=0}>
          <Icon name="plus" size={16} color={G.white}/> Add to Cart
        </Btn>
      </Modal>

      {/* QTY MODAL — for regular products */}
      <Modal open={!!qtyModal} onClose={()=>setQtyModal(null)} title={qtyModal?.name||""}>
        <div style={{ background:`${G.green}11`,border:`1px solid ${G.green}33`,borderRadius:10,padding:"10px 14px",marginBottom:14,textAlign:"center" }}>
          <div style={{ color:G.muted,fontSize:12,marginBottom:2 }}>Price each</div>
          <div style={{ color:G.bright,fontSize:22,fontWeight:800 }}>{fmt(qtyModal?.price||0)}</div>
        </div>
        <div style={{ marginBottom:12 }}>
          <div style={{ color:G.muted,fontSize:11,marginBottom:8,fontWeight:700,textTransform:"uppercase",letterSpacing:1 }}>Quick Quantity:</div>
          <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8 }}>
            {[1,2,3,4,5,6,7,8,10].map(n=>(
              <button key={n} onClick={()=>setQtyInput(String(n))}
                style={{ background:qtyInput===String(n)?G.green:G.mid,border:`1.5px solid ${qtyInput===String(n)?G.bright:G.border}`,borderRadius:10,padding:"10px 0",color:qtyInput===String(n)?G.white:G.text,fontWeight:700,fontSize:16,cursor:"pointer",textAlign:"center" }}>
                {n}
              </button>
            ))}
          </div>
        </div>
        <div style={{ marginBottom:14 }}>
          <div style={{ color:G.muted,fontSize:11,marginBottom:6,fontWeight:700,textTransform:"uppercase",letterSpacing:1 }}>Or type quantity:</div>
          <input type="number" value={qtyInput} onChange={e=>setQtyInput(e.target.value)} min="1"
            style={{ width:"100%",background:G.mid,border:`1.5px solid ${G.border}`,borderRadius:10,padding:"11px 14px",color:G.text,fontSize:15,outline:"none",boxSizing:"border-box" }}/>
        </div>
        {parseInt(qtyInput)>0 && qtyModal && (
          <div style={{ background:`${G.bright}11`,border:`1px solid ${G.bright}33`,borderRadius:12,padding:"10px 16px",textAlign:"center",marginBottom:14 }}>
            <div style={{ color:G.muted,fontSize:12 }}>{qtyInput} × {fmt(qtyModal.price)}</div>
            <div style={{ color:G.bright,fontSize:28,fontWeight:900 }}>{fmt(parseInt(qtyInput)*qtyModal.price)}</div>
          </div>
        )}
        <Btn onClick={()=>{
          const qty = parseInt(qtyInput)||1;
          const prod = qtyModal;
          setCart(prev => {
            const ex = prev.find(i => i.barcode === prod.barcode);
            if (ex) return prev.map(i => i.barcode===prod.barcode ? {...i,qty:i.qty+qty} : i);
            return [...prev, { ...prod, qty }];
          });
          setShowGrid(false);
          showToast(`✅ ${prod.name} ×${qty} added!`);
          setQtyModal(null); setQtyInput("1");
        }} color={G.green} full disabled={!parseInt(qtyInput)||parseInt(qtyInput)<1}>
          <Icon name="check" size={16} color={G.white}/>
          {parseInt(qtyInput)>0&&qtyModal ? `Add ×${qtyInput} — ${fmt(parseInt(qtyInput)*qtyModal.price)}` : "Select quantity"}
        </Btn>
      </Modal>

      {/* EDIT DEBT NAME */}
      <Modal open={!!editDebtModal} onClose={()=>setEditDebtModal(null)} title="Edit Name">
        <Input label="Customer Name" value={editDebtName} onChange={setEditDebtName} autoFocus/>
        <Btn onClick={saveDebtName} color={G.orange} full disabled={!editDebtName.trim()||syncing}>
          <Icon name="check" size={16} color={G.white}/> {syncing?"Saving...":"Save Name"}
        </Btn>
      </Modal>

      {/* DEBT HISTORY */}
      <Modal open={!!debtHistModal} onClose={()=>setDebtHistModal(null)} title={`History — ${debtHistModal?.name}`}>
        <div style={{ marginBottom:12 }}>
          <div style={{ color:G.muted,fontSize:11,marginBottom:4 }}>TOTAL BALANCE</div>
          <div style={{ color:G.orange,fontSize:28,fontWeight:900 }}>{fmt(debtHistModal?.balance||0)}</div>
        </div>
        {(debtHistModal?.history||[]).length===0 && (
          <div style={{ textAlign:"center",padding:"20px",color:G.muted,fontSize:13 }}>No history yet</div>
        )}
        {(debtHistModal?.history||[]).map((h,i)=>(
          <div key={i} style={{ borderBottom:`1px solid ${G.border}`,padding:"12px 0" }}>
            <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:6 }}>
              <div style={{ color:G.muted,fontSize:11 }}>{new Date(h.date).toLocaleString("en-PH",{month:"short",day:"numeric",year:"numeric",hour:"2-digit",minute:"2-digit"})}</div>
              <div style={{ color:G.orange,fontWeight:800,fontSize:15 }}>{fmt(h.total)}</div>
            </div>
            {(h.items||[]).length>0 ? (
              <div style={{ background:G.mid,borderRadius:8,padding:"8px 10px" }}>
                {(h.items||[]).map((x,j)=>(
                  <div key={j} style={{ display:"flex",justifyContent:"space-between",alignItems:"center",paddingBottom:j<h.items.length-1?4:0,marginBottom:j<h.items.length-1?4:0,borderBottom:j<h.items.length-1?`1px solid ${G.border}`:"none" }}>
                    <span style={{ color:G.text,fontSize:13 }}>{x.name}{x.label?"":`  ×${x.qty}`}</span>
                    <span style={{ color:G.bright,fontSize:13,fontWeight:700 }}>{fmt((x.price||0)*(x.qty||1))}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ color:G.muted,fontSize:12,fontStyle:"italic" }}>No item details saved</div>
            )}
          </div>
        ))}
      </Modal>

      {/* CREDIT CUSTOMER MANAGEMENT MODAL */}
      <Modal open={creditMgmtModal} onClose={()=>{setCreditMgmtModal(false);setNewCreditName("");setNewCreditNotes("");}} title="Add sa Credit List">
        <div style={{ background:`${G.green}11`,border:`1px solid ${G.green}33`,borderRadius:10,padding:"10px 14px",marginBottom:14,fontSize:12,color:G.muted,lineHeight:1.6 }}>
          📒 Isulat ang ngalan sa customer nga <span style={{ color:G.bright,fontWeight:700 }}>pwede mag-utang</span>. Sama sa notebook — i-lista daan, dayon proceed sa utang sa POS.
        </div>
        <Input label="Ngalan sa Customer" value={newCreditName} onChange={setNewCreditName} placeholder="e.g. Juan dela Cruz" autoFocus/>
        <Input label="Notes (optional)" value={newCreditNotes} onChange={setNewCreditNotes} placeholder="e.g. Suki, neighbor, etc."/>
        {creditCustomers.length > 0 && (
          <div style={{ marginBottom:14 }}>
            <div style={{ color:G.muted,fontSize:11,fontWeight:700,letterSpacing:1,textTransform:"uppercase",marginBottom:8 }}>Naa nang sa Lista ({creditCustomers.length})</div>
            <div style={{ background:G.dark,border:`1px solid ${G.border}`,borderRadius:10,overflow:"hidden",maxHeight:150,overflowY:"auto" }}>
              {creditCustomers.map((c,i)=>(
                <div key={c.id} style={{ display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 12px",borderBottom:i<creditCustomers.length-1?`1px solid ${G.border}`:"none" }}>
                  <div>
                    <div style={{ color:G.text,fontSize:13,fontWeight:600 }}>{c.name}</div>
                    {c.notes && <div style={{ color:G.muted,fontSize:11 }}>{c.notes}</div>}
                  </div>
                  <button onClick={()=>removeCreditCustomer(c.id,c.name)} style={{ background:"none",border:"none",cursor:"pointer",padding:4 }}>
                    <Icon name="trash" size={13} color={G.red}/>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
        <Btn onClick={addCreditCustomer} color={G.green} full disabled={!newCreditName.trim()||syncing}>
          <Icon name="plus" size={16} color={G.white}/> {syncing?"Saving...":"Add sa Lista"}
        </Btn>
      </Modal>

    </div>
  );
}
