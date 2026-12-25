// Tahap 2: tugas, laporan, poin
const lamaHome=home;
home=async function(){await lamaHome();if(me.role!="Menunggu")await tugas().catch(fail)};
if(me&&me.role!="Menunggu")setTimeout(()=>tugas().catch(fail));

async function tugas(){
  let box=$("tugas");
  if(!box){box=document.createElement("div");box.id="tugas";view.insertBefore(box,$("out"))}
  const lead=["Admin","Ketua"].includes(me.role),planner=lead||me.role=="Divisi Media";
  const set=(await db.doc("settings/tugas").get()).data()||{max:2,types:{}};
  const list=(await db.collection("tasks").get()).docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>a.date.localeCompare(b.date));
  const users=planner?(await db.collection("users").get()).docs.map(d=>({id:d.id,...d.data()})).filter(u=>u.role!="Menunggu"):[];
  const aktif=id=>list.filter(t=>t.uid==id&&t.status!="selesai").length;
  const opt=users.map(u=>`<option value="${u.id}">${esc(u.name)} (${aktif(u.id)} tugas)</option>`).join("");

  const poin={};list.filter(t=>t.status=="selesai").forEach(t=>{poin[t.uid]=poin[t.uid]||{n:t.uname,p:0};poin[t.uid].p+=t.points});
  const rank=Object.values(poin).sort((a,b)=>b.p-a.p).map((x,i)=>`<p>${i+1}. ${esc(x.n)} — <b>${x.p} poin</b></p>`).join("")||"<p>Belum ada poin.</p>";

  const kartu=t=>`<div class="c"><b>${esc(t.title)}</b><br>${esc(t.date)} · ${esc(t.type)} · ${esc(t.points)} poin<br>${t.uid?esc(t.uname)+" · "+esc(t.status):"Belum diambil"}${t.report?"<br>Laporan: "+esc(t.report):""}
    ${t.status=="buka"?`<button data-a="ambil" data-id="${t.id}">Ambil tugas</button>`+(planner?`<select data-tunjuk="${t.id}"><option value="">Tunjuk anggota…</option>${opt}</select>`:""):""}
    ${t.status=="diambil"&&t.uid==me.id?`<button data-a="lapor" data-id="${t.id}">Kirim laporan</button>`:""}
    ${t.status=="menunggu"&&lead?`<button data-a="setuju" data-id="${t.id}">Setujui</button>`:""}
    ${lead?`<button data-a="hapus" data-id="${t.id}">Hapus</button>`:""}</div>`;

  box.innerHTML=`<div class="c"><b>Peringkat anggota</b>${rank}</div><div class="c"><b>Jadwal tugas</b><br>Maksimal ${esc(set.max)} tugas berjalan per orang.</div>${list.map(kartu).join("")}`
  +(planner?`<div class="c"><b>Tambah tugas</b><input id="tj" placeholder="Judul tugas"><input id="td" type="date"><select id="tt">${Object.entries(set.types).map(([k,v])=>`<option value="${esc(k)}">${esc(k)} (${esc(v)} poin)</option>`).join("")}</select><button data-a="tambah">Tambah</button></div>`:"")
  +(me.role=="Admin"?`<div class="c"><b>Tipe tugas dan poin</b><p>Satu baris satu tipe, contoh: Liputan=10</p><textarea id="tp" rows="5" style="width:100%">${esc(Object.entries(set.types).map(([k,v])=>k+"="+v).join("\n"))}</textarea><input id="mx" type="number" value="${esc(set.max)}"><button data-a="atur">Simpan</button></div>`:"");

  const doc=id=>db.doc("tasks/"+id);
  const run=p=>p.then(tugas).catch(fail);
  box.onclick=e=>{
    const {a,id}=e.target.dataset;if(!a)return;
    if(a=="ambil"){if(aktif(me.id)>=set.max)return alert("Sudah mencapai batas tugas");run(doc(id).update({uid:me.id,uname:me.name,status:"diambil"}))}
    if(a=="lapor"){const r=prompt("Tulis laporan atau link hasil kerja");if(r)run(doc(id).update({status:"menunggu",report:r}))}
    if(a=="setuju")run(doc(id).update({status:"selesai"}));
    if(a=="hapus"&&confirm("Hapus tugas ini? Poinnya ikut hilang."))run(doc(id).delete());
    if(a=="tambah"){const title=$("tj").value.trim(),date=$("td").value,type=$("tt").value;
      if(!title||!date||!type)return alert("Lengkapi judul, tanggal, dan tipe");
      run(db.collection("tasks").add({title,date,type,points:set.types[type],uid:"",uname:"",status:"buka",report:""}))}
    if(a=="atur"){const types={};$("tp").value.split("\n").forEach(b=>{const [k,v]=b.split("=");if(k.trim()&&+v>0)types[k.trim()]=+v});
      run(db.doc("settings/tugas").set({types,max:+$("mx").value||2}))}
  };
  box.onchange=e=>{const id=e.target.dataset.tunjuk,u=users.find(x=>x.id==e.target.value);
    if(id&&u)run(doc(id).update({uid:u.id,uname:u.name,status:"diambil"}))};
}
