// This copy ships in the first HTML response. It stays readable without
// JavaScript, WebGL or an audio device, and shares the room's project data.
import {siteName,person,contact,training} from '../docs/profile.js'
import {projects,projectText,measures} from '../docs/projects.js'
import {history,cv} from '../docs/journal.js'
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const link=(name,url)=>'<a href="'+escape(url)+'" target="_blank" rel="noopener noreferrer">'+escape(name)+'</a>'
const profileLinks=person.profiles.map(([title,url])=>link(title,url)).join(' ')
const pdf='<a class="read-cv" href="'+cv.url+'" download="'+cv.file+'">Download CV · PDF</a>'
const list=projects.map((p,i)=>
 '<section class="study" style="--accent:'+p.accent+'">'+
 '<span class="meta"><i aria-hidden="true"></i>'+String(i+1).padStart(2,'0')+' / '+escape(p.topic)+'</span>'+
 '<h3>'+escape(p.name)+'</h3><p>'+escape(projectText(p))+'</p>'+
 '<p class="metric">'+escape(measures(p))+'</p><div class="try-links"><a href="#try-'+p.id+'">'+escape(p.cta)+'</a><a href="#notes-'+p.id+'">Journal</a></div>'+link(p.source,p.url)+'</section>'
).join('\n')
const timeline=history.map(e=>
 '<section class="role"><div><span class="meta">'+escape(e.dates)+'</span><h3>'+escape(e.title||e.label)+'</h3>'+
 '<p class="org">'+escape(e.org||e.where)+'</p></div><div><p>'+escape([...e.lines,...e.more].join(' '))+'</p>'+
 (e.url?link(e.link,e.url):'')+'</div></section>'
).join('\n')
export const reading=[
 '<header><button data-action="home"><img class="stride" src="./assets/stride.svg" alt="">3D room</button><span class="unavailable" hidden>Text view</span>'+pdf+'</header>',
 '<h1 id="reader-title">'+escape(person.name)+'</h1>',
 '<span class="meta">'+escape(person.title)+' / '+escape(person.location)+'</span>',
 '<p class="lead">I’ve worked with satellite telemetry, radio signals, brain scans and spoken Kazakh. Outside work, I train for triathlons and run ultramarathons.</p>',
 '<div class="profiles">'+profileLinks+'</div>',
 '<div class="jump-list try-links-reader"><button data-scroll="read-projects">Projects ↓</button><button data-scroll="read-work">Experience ↓</button><button data-scroll="read-sport">Racing ↓</button></div>',
 '<h2 id="read-projects" tabindex="-1">Selected projects</h2>',list,
 '<h2 id="read-work" tabindex="-1">Work &amp; education</h2>',timeline,
 '<h2 id="read-sport" tabindex="-1">After hours</h2><p>'+escape(training.bike[2]+' '+training.run[2])+'</p>',
 '<div class="record-strip"><span>Egypt 70.3 · GPS splits</span><div>Swim <b>47:57</b></div><div>Bike <b>3:42:13</b></div><div>Run <b>2:45:53</b></div></div>',
 '<h2>Get in touch</h2><p>'+escape(contact)+'</p><div class="profiles">'+profileLinks+'</div>'
].join('\n')
export function meta(url){
 const image=url+'assets/soyelshyngys.png'
 const description='Explore Shyngys Baizhan’s 3D workspace in Astana. Load five machine learning projects, open the work notebook or spin the pedals on his triathlon bike.'
 const title=siteName+' · '+person.name
 const data={
   '@context':'https://schema.org','@type':'ProfilePage',url,name:siteName,
   mainEntity:{'@type':'Person',name:person.name,alternateName:siteName,jobTitle:person.title,url,
     homeLocation:{'@type':'City',name:person.location},sameAs:person.profiles.map(([,url])=>url)}
 }
 return [
   '<title>'+title+'</title>',
   '<meta name="author" content="'+person.name+'">',
   '<meta name="description" content="'+description+'">',
   '<link rel="canonical" href="'+url+'">',
   ...Object.entries({'og:type':'website','og:site_name':siteName,'og:title':title,'og:url':url,'og:description':description,
     'og:image':image,'og:image:width':1200,'og:image:height':630,'og:image:type':'image/png',
     'og:image:alt':'Shyngys Baizhan, ML engineer and triathlete, above the Astana skyline at dusk.'
   }).map(([k,v])=>'<meta property="'+k+'" content="'+v+'">'),
   '<meta name="twitter:card" content="summary_large_image">',
   '<meta name="twitter:image" content="'+image+'">',
   '<script type="application/ld+json">'+JSON.stringify(data)+'</script>'
 ].join('\n')
}
