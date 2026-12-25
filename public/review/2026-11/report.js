'use strict';
const agency='SeelD';
const reportName='סקירת שווקים • נובמבר 2026';
const guideName='מדריך הטבות מס לסוף שנת 2026';
const phone='972523097444';
const contactFor=(text)=>'https://wa.me/'+phone+'?text='+encodeURIComponent(text);
const readReport='היי, אני קורא/ת את סקירת השווקים של נובמבר 2026 ואשמח לשיחה';
const readGuide='היי, אני קורא/ת את מדריך הפקדות סוף השנה ואשמח לפרטים';
const contactLogo=document.querySelector('.compact-logo').cloneNode(true);
contactLogo.className='agency-link';
const logo='<div class="logo">'+contactLogo.outerHTML+'</div>';
const arrow='<span aria-hidden="true" class="arrow"></span>';
const wa='<svg aria-hidden="true"><use href="#whatsapp"/></svg>';
const btn=(id,label,cl='pill')=>'<a class="'+cl+'" href="#'+id+'">'+label+' '+arrow+'</a>';
const offer='<a class="offer" href="#guide"><small>רגע לפני סוף השנה</small><span class="tile"><span><strong>מדריך הפקדות סוף שנה 2026</strong>סוף השנה מתקרב, ואיתו ההזדמנות לנצל את הטבות המס ולחזק את החיסכון שלכם.</span><img src="/review/2026-11/assets/year-green.webp" alt=""></span><em>למדריך '+arrow+'</em></a>';
const tag=(s)=>'<div class="title"><h1>'+s+'</h1></div>';
const lead=(s)=>'<p class="lead">'+s+'</p>';
const para=(s)=>'<p>'+s+'</p>';
const h=(s)=>'<h2>'+s+'</h2>';
const box=(title,s)=>'<aside>'+(title?'<h2>'+title+'</h2>':'')+para(s)+'</aside>';
const bullets=(...items)=>'<ul>'+items.map(s=>'<li>'+s+'</li>').join('')+'</ul>';
const numbered=(...items)=>'<ol>'+items.map(s=>'<li>'+s+'</li>').join('')+'</ol>';
const shekel=(n)=>'<b class="amount" data-amount="'+n+'"><bdi dir="ltr">'+n.toLocaleString('en-US')+'</bdi>&nbsp;₪</b>';
const track=(text,i=1,n=1,home='')=>'<div class="track">'+(home?'<a class="menu" href="#'+home+'"><span aria-hidden="true" class="arrow back-arrow"></span> תפריט</a>':'')+'<span class="trackText">'+text+'</span><span class="trackLine" style="--end:'+(i/n*100)+'%"></span>'+(home?'<bdi dir="ltr">'+i+'/'+n+'</bdi>':'<a class="toc review-home" href="#1">לשער הסקירה</a>')+'</div>';
const foot=home=>'<div class="foot">'+contactLogo.outerHTML+'<a class="back" href="#'+home+'"><span aria-hidden="true" class="arrow back-arrow"></span> חזרה לתפריט</a></div>';
function disclaimer(guide=false) {
 const a=guide?'במדריך':'בסקירה',b=guide?'זה':'זו';
 return '<div class="disclaimer">'+
 para('המידע '+a+' '+b+' מוצג כשירות לקורא והוא בעל אופי כללי. אין בו משום המלצה, חוות דעת מקצועית, ייעוץ או שיווק השקעות, ייעוץ או שיווק פנסיוני, ייעוץ מס או תחליף לייעוץ אישי המותאם לצרכיו ולנתוניו של כל אדם.')+
 (guide?para('הנתונים, התקרות והטבות המס המוצגים במדריך מבוססים על המידע והוראות הדין הידועים במועד פרסומו ועשויים להשתנות. הזכאות להטבות המס כפופה לתנאי הדין ולנסיבותיו האישיות של כל אדם.'):'')+
 para('השקעות ופעולות פיננסיות כרוכות בסיכונים. אין באמור '+a+' משום התחייבות או הבטחה לתשואה או לרווח. מומלץ להיוועץ בבעל רישיון מתאים או באיש מקצוע מוסמך, לפי העניין, בטרם קבלת החלטות פיננסיות.')+
 para('המידע '+a+' מבוסס על מקורות הנחשבים מהימנים, נכון למועד הפרסום, ועשוי להשתנות מעת לעת. על אף המאמצים להבטיח את דיוק המידע, אין ערובה לשלמותו או להיעדר טעויות בו.')+
 '</div>';
}
const more=(dst,label='המשך')=>'<div class="next">'+btn(dst,label,'go')+'</div>';
const callout=(isGuide,persona='')=>'<a class="callout" href="'+contactFor(isGuide?'היי, קראתי את מדריך הטבות סוף השנה ל'+persona+' ואשמח לבדוק מה מגיע לי':'היי, קראתי את סקירת השווקים של נובמבר 2026 ואשמח לבדוק מה זה אומר על החיסכון שלי')+'" target="_blank" rel="noopener noreferrer">'+(isGuide?'<img src="/review/2026-11/assets/calendar.webp" alt="">':'')+'<strong>'+(isGuide?'למימוש הטבות סוף שנה - צרו קשר עם המתכנן/ת הפיננסי/ת שלכם':'רוצים לבדוק מה זה אומר על החיסכון שלכם?')+'</strong><span class="chat"><span class="mark" role="img" aria-label="וואטסאפ">'+wa+'</span><span>לשיחה עם <bdi dir="ltr">SeelD</bdi></span></span></a>';
const val=(s)=>'<td class="value"><i class="'+(s.startsWith('+')?'rise':'fall')+'" aria-hidden="true">'+(s.startsWith('+')?'▲':'▼')+'</i><bdi dir="ltr">'+s+'%</bdi></td>';
const indices=[
 ['il','ת"א-35','-2'],['il','ת"א-90','+3.8'],['il','סקטור הבנקים','-2.8'],
 ['us','<bdi>S&amp;P 500</bdi>','-3.1'],['us','נאסד"ק','-3.8'],['us',"דאו ג'ונס",'-1.8'],
 ['us','מסלולים עוקבי <bdi>S&amp;P 500</bdi>, בשקלים','+1.1'],['usd','שקל-דולר (שער הדולר)','+6.3']
];
function cover(){
 const one=indices.map(([flag,name,rate])=>'<tr><th scope="row"><span class="index"><svg aria-hidden="true"><use href="#'+flag+'"/></svg><span>'+name+'</span></span></th>'+val(rate)+'</tr>').join('');
 const two=[['כללי','-0.7','+5.9'],['מנייתי','-2.7','+7.6']].map(([name,current,total])=>'<tr><th scope="row">'+name+'</th>'+val(current)+val(total)+'</tr>').join('');
 return logo+'<div class="snapshot"><h1>מצב השוק</h1><p class="monthly">החודשי</p><p class="date">נתונים לחודש נובמבר 2026</p>'+
 '<table><caption>מדדים מובילים</caption><thead><tr><th scope="col">המדד</th><th scope="col">נובמבר</th></tr></thead><tbody>'+one+'</tbody></table>'+
 '<table><caption>קופות גמל וקרנות השתלמות (ממוצע)</caption><thead><tr><th scope="col">מסלול</th><th scope="col">נובמבר</th><th scope="col">מתחילת 2026</th></tr></thead><tbody>'+two+'</tbody></table>'+
 '<p class="note">שינוי בקירוב. תשואות הקופות: גמל נט, ממוצע משוקלל לפי נכסים, לפני דמי ניהול. הנתונים מתחילת 2026 מתייחסים ל־11 החודשים הראשונים של השנה. השינוי בשער הדולר היציג של בנק ישראל נמדד מ־<bdi dir="ltr">30.10</bdi> עד <bdi dir="ltr">30.11.2026</bdi>.</p></div>'+
 '<div class="actions">'+btn('3','לסקירה המלאה')+'<a class="toc" href="#2">או לתוכן העניינים</a></div>'+offer;
}
const start='חודש נובמבר 2026 נחרט בזיכרון המשקיעים כחודש תנודתי וסוער במיוחד, שהזכיר רכבת הרים קלאסית בשווקים הפיננסיים בארץ ובעולם.';
function contents(){
 return track('תוכן העניינים')+logo+tag('סקירת שווקים מקיפה')+lead('נובמבר 2026')+para(start)+
 '<nav>'+btn('3','רכבת הרים בשווקים')+btn('4','מה קרה בישראל')+btn('5','מה קרה בחו"ל')+'</nav>'+offer+disclaimer();
}
const overview=lead('הקדמה כללית')+tag('רכבת הרים בשווקים הפיננסיים')+
 para(start+' לאחר שבמרבית ימי החודש נרשם גל מימושים חריף, הגיע השבוע האחרון של החודש והביא עמו <u>התאוששות חדה שקיזזה חלק ניכר מההפסדים.</u>')+
 para('הסערה שפקדה את השווקים נגרמה משילוב של מספר כוחות מרכזיים. טלטלה עזה במניות הטכנולוגיה והבינה המלאכותית (AI) בארצות הברית, נתוני אינפלציה עיקשים מעבר לים שהגבירו את ההערכות להעלאת ריבית נוספת, לצד אי־ודאות פוליטית וביטחונית בזירה המקומית.')+
 box('','לתנודתיות זו הייתה השפעה ישירה על תיקי ההשקעות של הציבור. על פי נתוני גמל נט של רשות שוק ההון, קופות הגמל וקרנות ההשתלמות במסלולים הכלליים רשמו בנובמבר תשואה שלילית ממוצעת של כ־0.7%, ואילו המסלולים המנייתיים ירדו בשיעור חד יותר של כ־2.7%. עם זאת, חשוב לראות את התמונה הרחבה. <b>בסיכום אחד עשר החודשים הראשונים של שנת 2026, התיקים שומרים על חוסן מרשים</b> עם תשואה מצטברת חיובית של כ־5.9% במסלול הכללי וכ־7.6% במסלול המנייתי.')+more('4','המשך: מה קרה בישראל');
const israel=tag('ישראל')+lead('תמונה מעורבת, אינפלציה יורדת ודולר מזנק')+
 para('השוק המקומי בישראל הציג במהלך נובמבר מגמה מעורבת ומורכבת, שהושפעה הן מהתרחשויות פוליטיות פנימיות והן מהרוחות הקרות שנשבו מוול סטריט.')+
 h('ביצועי המדדים והסקטורים בבורסה בתל אביב')+
 para('בסיכום החודשי, מדדי המניות המובילים בתל אביב נעו בכיוונים מנוגדים. מדד ת"א-35, הכולל את החברות הגדולות במשק, איבד כ־2% מערכו, כשהוא סובל בעיקר מהירידות במניות הטכנולוגיה הדואליות שהושפעו מענף השבבים בארה"ב, לצד החולשה בסקטור הבנקים שירד בכ־2.8%. לעומת זאת, <u>מדד ת"א-90 רשם עליות מרשימות של כ־3.8%.</u>')+
 h('הפתעת האינפלציה והחלטת הריבית')+
 box('','למרות הירידה המרשימה באינפלציה, <b>החליט בנק ישראל להותיר את הריבית ללא שינוי ברמה של 3.25%.</b> החלטת הבנק נבעה ממספר גורמים מעכבים ביניהם היחלשות השקל ואי הוודאות הפוליטית והגיאופוליטית.')+
 h('אפקט הפיחות')+
 para('להיחלשות השקל הייתה גם נקודת אור עבור המשקיעים הישראלים. הזינוק בשער הדולר קיזז את הירידות שנרשמו בשווקי המניות בחו"ל במונחים שקליים. הדבר בלט במיוחד במסלולי ההשקעה העוקבים אחר מדד <bdi>S&amp;P 500</bdi>, אשר למרות הירידה בדולרים, הציגו תשואה שקלית חיובית של כ־1.1% במהלך נובמבר.')+more('5','המשך: מה קרה בחו"ל');
const abroad=tag('חו"ל')+lead('דרמת הבינה המלאכותית, אינפלציה אמריקאית ופוליטיקה עולמית')+
 para('השווקים הגלובליים, ובראשם הבורסות בארצות הברית, חוו נובמבר מאתגר במיוחד, שבו נרשמו ירידות שערים במדדים המובילים. מדד ה־<bdi>S&amp;P 500</bdi> איבד כ־3.1%, מדד הנאסד"ק ירד בכ־3.8%, ומדד הדאו ג\'ונס ירד בכ־1.8%. באירופה המגמה הייתה מתונה יותר בזכות משקל נמוך יותר של מניות הטכנולוגיה, בעוד הבורסות במזרח הרחוק ספגו ירידות חדות.')+
 h('הדרמה בענף הבינה המלאכותית (AI)')+
 para('מוקד הסערה בבורסות ארה"ב היה סקטור הטכנולוגיה, וליתר דיוק תחום הבינה המלאכותית, שבו התרחשו מספר אירועים יוצאי דופן ביניהם טלטלה במניית אנבידיה, הנפקת חברת אנתרופיק וחשש המשקיעים מאתגרי תשתיות והשקעות עתק שנדרשות בעתיד.')+
 box('','במבט קדימה, האירועים של נובמבר 2026 מסמנים <b>מעבר משלב של אופוריה ממהפכת הבינה המלאכותית לשלב בוחן ובוגר יותר</b>, שבו השווקים דורשים לראות מודלים עסקיים יציבים ותשואה ממשית על ההשקעות אדירות ההון.')+
 h('לסיכום')+para('חודש נובמבר הוכיח כי למרות הזעזועים בטווח הקצר, תיק ההשקעות המפוזר של החוסכים בישראל הציג חוסן חיובי במבט מצטבר מתחילת השנה. ניהול מושכל, סבלנות והסתכלות לטווח ארוך ממשיכים להיות מצפן העבודה המרכזי בעולם פיננסי משתנה.')+offer+callout(false);
const guideCover=logo+'<h1 class="big">השנה מסתיימת.</h1><div class="title"><h2>ומה עם הכסף שלכם?</h2></div>'+
 para('סוף השנה מתקרב, ואיתו ההזדמנות לנצל את הטבות המס ולחזק את החיסכון שלכם.')+
 '<div class="yearImage"><img src="/review/2026-11/assets/year-green.webp" alt="2026" width="1030" height="660"></div><div class="actions">'+btn('guide-2','מהן הטבות המס לסוף השנה?')+'<div><a class="toc" href="#1">לסקירת השווקים</a></div></div>';
const guideMenu=track('תפריט ראשי')+logo+tag('שנת 2026')+lead('סיפקה לנו לא מעט דרמות בשוקי ההון בארץ ובעולם.')+
 para('תנודתיות בשווקים, שינויים בסביבה הכלכלית, התפתחויות גיאופוליטיות ומהפכת הבינה המלאכותית ממשיכים להשפיע על עולם ההשקעות ולשנות את כללי המשחק.')+
 para('רגע לפני שאנחנו נפרדים משנת 2026, יש נושא אחד שכדאי להקדיש לו תשומת לב. <b><u>הכסף שלכם וההזדמנויות שאולי עדיין לא ניצלתם.</u></b>')+
 para('בכל שנה שכירים, עצמאים, בעלי שליטה וגמלאים עשויים להיות זכאים להטבות מס משמעותיות. היערכות נכונה לקראת סוף שנת המס יכולה לסייע במיצוי ההטבות, בחיזוק הביטחון, החיסכון ובתכנון פיננסי חכם יותר לעתיד.')+
 para('באמצעות בחינה של החסכונות והמוצרים הפיננסיים הקיימים, ניתן לזהות הזדמנויות לחיסכון במס ולבחון דרכים נוספות לניהול יעיל של הכסף, בהתאם לצרכים ולמטרות האישיות שלכם.')+
 para('עם סיומה של שנת המס 2026 תסתיים גם האפשרות לנצל חלק מאותן הטבות מס. ובדיוק בשביל זה ריכזנו עבורכם את ההטבות, התקרות והאפשרויות שכדאי להכיר רגע לפני ששנת המס מסתיימת.')+
 '<nav>'+btn('guide-3','אני גמלאי')+btn('guide-6','אני שכיר')+btn('guide-8','אני עצמאי')+'</nav>'+disclaimer(true);
const before=h('מה כדאי לבדוק לפני סוף השנה?');
const important=h('מה חשוב לדעת?');
const ceilings=h('מהן תקרות ההפקדה לשנת 2026?');
const pensioner=tag("פוליסות חיסכון ופיקדונות בנקאיים - סעיף 125 ד׳")+
 lead('האם אתם או בני זוגכם נולדתם עד 1 בינואר 1948, כולל?')+
 para('ייתכן שאתם זכאים להטבת מס על הכנסות מריבית מפיקדונות בנקאיים ומתוכניות חיסכון, ובמקרים המתאימים גם על רווחים מפוליסות חיסכון.')+
 box('מהי פוליסת חיסכון?','פוליסת חיסכון היא מוצר חיסכון והשקעה המנוהל על ידי חברת ביטוח, המאפשר להשקיע במסלולים שונים ולשמור על נזילות הכספים, בכפוף לתנאי הפוליסה. ככלל, המס על הרווחים משולם בעת משיכת הכספים.')+
 h('מהי הטבת המס לפי סעיף 125ד׳?')+
 para('ההטבה מאפשרת לזכאים ליהנות מפטור ממס על הכנסות מריבית, עד לתקרה הקבועה בחוק. <b>תקרות הפטור לשנת 2026</b>')+
 bullets(shekel(15000)+' ליחיד – כאשר אחד מבני הזוג עומד בתנאי הזכאות.',shekel(18360)+' לזוג – כאשר שני בני הזוג עומדים בתנאי הזכאות.')+
 para('התקרות מתייחסות להכנסה מריבית הזכאית לפטור, ולא לסכום החזר המס.')+
 h('כיצד ניתן לממש את ההטבה?')+
 para('בפיקדונות בנקאיים ההטבה עשויה להינתן באופן אוטומטי. בפוליסות חיסכון ניתן לבחון ביצוע פדיון רעיוני, המאפשר מימוש רווחים לצורכי מס ללא משיכת הכספים בפועל, בכפוף לתנאי המוצר והדין.')+
 h('מה כדאי לעשות לפני סוף השנה?')+
 para('אם אתם עומדים בתנאי הזכאות ומחזיקים בפוליסת חיסכון או בפיקדונות בנקאיים, <u>מומלץ לבדוק האם אתם מנצלים את הטבת המס המגיעה לכם.</u>');
const savings=para('ייתכן שעדיין לא ניצלתם את מלוא תקרת ההפקדה השנתית לקופת גמל להשקעה. רגע לפני סיום שנת 2026, כדאי לבדוק את האפשרות להגדיל את החיסכון וליהנות מהיתרונות שמציע המוצר.')+
 box('מהי קופת גמל להשקעה?','קופת גמל להשקעה היא מוצר חיסכון המאפשר לכל אדם לחסוך ולהשקיע כספים בשוק ההון, תוך שמירה על גמישות ונזילות. ניתן להפקיד כספים באופן חד־פעמי או שוטף, לבחור מבין מגוון מסלולי השקעה ולמשוך את הכספים בכל עת, בהתאם לצורך.')+
 h('מהי ההטבה לתקרת ההפקדה לשנת 2026?')+
 bullets('תקרת ההפקדה לשנת 2026 היא '+shekel(83641)+' לאדם.')+
 para('התקרה שנתית ואישית, וחלה על סך ההפקדות בכל קופות הגמל להשקעה הרשומות על שם אותו אדם. הפקדה אינה מעניקה הטבת מס מיידית.')+
 important+numbered('<b>נזילות וגמישות בניהול החיסכון.</b>'+para('ניתן למשוך את הכספים בכל עת, באופן מלא או חלקי, ללא קנס משיכה. במשיכה רגילה יחול ככלל מס בשיעור של 25% על הרווח הריאלי.')+para('ניתן לבחור בין מסלולי השקעה ברמות סיכון שונות ולעבור ביניהם ללא אירוע מס במועד המעבר.'),
 '<b>אפשרות לפטור ממס בגיל הפרישה.</b>'+para('החל מגיל 60 ניתן, בכפוף לתנאי הדין, להעביר את הכספים לקופה משלמת לקצבה ולקבלם כקצבה חודשית הפטורה ממס, בהתאם לתנאים החלים.')+para('יתרון זה מאפשר לשלב בין חיסכון נזיל לאורך השנים לבין הגדלת ההכנסה החודשית בתקופת הפרישה.'))+
 before+para('מכיוון שתקרת ההפקדה מתחדשת בכל שנה, כדאי לבדוק האם ניצלתם את אפשרות ההפקדה לשנת 2026, בהתאם ליכולת הכלכלית ולמטרות החיסכון שלכם.');
const pensionPays=tag('הפקדה לקופת גמל - מקבלי קצבה')+
 box('הטבות מס גם למקבלי קצבה','גם מקבלי קצבה עשויים ליהנות מהטבות מס של זיכוי וניכוי על הפקדה לקופת גמל במעמד עצמאי. ההפקדה עשויה להקטין את חבות המס בהתאם להכנסה החייבת, להפקדות שבוצעו ולתנאי הזכאות.')+
 h('ומה היתרון הנוסף?')+para('מעבר להטבות המס הניתנות על ההפקדה, הפקדה עד תקרה שנתית של '+shekel(38412)+' עשויה להיחשב הפקדה לקצבה מזכה. בהתאם לסיווג הכספים ולתנאי הדין, <u>המוטבים עשויים לקבל את כספי התגמולים והרווחים בפטור ממס.</u> רווחים חדשים שיצטברו לאחר שלושה חודשים ממועד הפטירה עשויים להתחייב במס.');
const employees=tag('הפקדות עצמאיות לשכירים')+
 para('ייתכן שמגיעות לכם הטבות מס נוספות על החיסכון הפנסיוני שלכם.')+
 para('שכירים רבים אינם מודעים לכך שהמעסיק לא תמיד מפריש לפנסיה על מלוא השכר שלהם. למשל, רכיבי שכר כמו שעות נוספות, עמלות או בונוסים עשויים שלא להיכלל בחישוב ההפקדות לפנסיה.')+
 para('במקרים אלו, ניתן להפקיד כספים באופן עצמאי לקרן הפנסיה וליהנות <u>משתי הטבות מס אפשריות.</u>')+
 numbered('<b>זיכוי ממס - משלמים פחות מס.</b> הטבה המפחיתה ישירות את סכום מס ההכנסה שעליכם לשלם.',
 '<b>ניכוי ממס - מקטינים את ההכנסה החייבת.</b> חלק מההפקדה מופחת מההכנסה שעליה מחושב המס, וכך עשוי להקטין את תשלום המס.')+
 h('ומה היתרון הנוסף?')+para('מעבר להטבות המס, ההפקדות מגדילות את החיסכון לגיל הפרישה ועשויות גם לשפר את הכיסוי הביטוחי למקרה של נכות או פטירה, בהתאם לתנאי הקרן.')+
 before+para('מומלץ לבדוק האם ישנם רכיבי שכר שלא בוצעו בגינם הפקדות לפנסיה, והאם ניתן לנצל הטבות מס נוספות באמצעות הפקדה עצמאית לפני סוף שנת 2026, בכפוף לתקרות ולתנאי הזכאות.');
const subhead=(type)=>'<p class="kicker">הטבות מס ל'+type+' - סוף שנה 2026</p>';
const studyFund=subhead('עצמאים')+tag('קרן השתלמות לעצמאים')+
 para('ייתכן שעדיין לא ניצלתם את מלוא הטבות המס המגיעות לכם כעצמאים. לקראת סוף שנת 2026, כדאי לבדוק את אפשרויות ההפקדה לקרן השתלמות ולמקסם את הטבות המס.')+
 box('מהי קרן השתלמות?','קרן השתלמות היא מכשיר חיסכון והשקעה לטווח בינוני, המאפשר לעצמאים ליהנות מהטבות מס על ההפקדות ומפטור ממס על הרווחים, בכפוף לתקרות ולתנאי החוק.')+
 ceilings+bullets(shekel(20566)+' – תקרת ההפקדה השנתית שהרווחים עליה פטורים ממס רווחי הון בכפוף לתנאים.', 'עד '+shekel(13203)+' מוכרים כהוצאה – 4.5% מההכנסה החייבת עד לתקרת הכנסה של '+shekel(293397)+'.')+
 important+numbered('<b>הטבת מס כפולה.</b> אפשרות להקטנת ההכנסה החייבת במס לצד פטור ממס על הרווחים, בהתאם לתנאי הזכאות.',
 '<b>חיסכון גמיש.</b> ככלל, ניתן למשוך את הכספים בפטור ממס לאחר שש שנים, בכפוף לתנאי הדין.')+
 before+para('תקרות ההפקדה מתחדשות מדי שנה. מומלץ לבדוק האם ניצלתם את הטבות המס לשנת 2026 ולבחון השלמת הפקדות בהתאם להכנסותיכם ולמטרות החיסכון שלכם.');
const pensionFund=tag('הפקדה למוצרים פנסיוניים - עצמאים')+
 para('ייתכן שעדיין לא ניצלתם את מלוא הטבות המס המגיעות לכם כעצמאים. לקראת סוף שנת 2026, כדאי לבדוק את ההפקדות לחיסכון הפנסיוני ולבחון אפשרות להשלמתן.')+
 box('מהו חיסכון פנסיוני לעצמאים?','חיסכון פנסיוני מאפשר לעצמאים לצבור כספים לגיל הפרישה באמצעות קרן פנסיה, ביטוח מנהלים או קופת גמל לקצבה, בהתאם לתנאי המוצר. ההפקדות עשויות להעניק הטבות מס ולסייע בבניית ביטחון כלכלי לעתיד.')+
 ceilings+para('הפקדה של עד '+shekel(38412)+' בשנה עשויה לזכות בהטבות מס, בכפוף להכנסה ולתנאי הזכאות. <b>ההטבה נחלקת לשני רכיבים.</b>')+
 bullets('<b>זיכוי ממס</b> על הפקדה של עד 5.5% מההכנסה המזכה, בכפוף לתקרת הפקדה של '+shekel(12804)+'.', '<b>ניכוי ממס</b> בגין הפקדה של עד 11% מההכנסה המזכה, בכפוף לתקרות הקבועות בחוק. תקרת ההפקדה לשנת 2026 היא '+shekel(25608)+'.')+
 important+numbered('<b>חובת הפקדה.</b> עצמאים העומדים בתנאי החוק מחויבים להפקיד לחיסכון פנסיוני. שיעור ההפקדה נקבע בהתאם להכנסה.',
 '<b>הטבות מס.</b> הפקדות מזכות עשויות להפחית את חבות המס באמצעות ניכוי מההכנסה החייבת וזיכוי ממס.')+
 before+para('מומלץ לבדוק האם עמדתם בחובת ההפקדה והאם ניצלתם את הטבות המס לשנת 2026. במידת הצורך, ניתן לבחון השלמת הפקדות בהתאם להכנסותיכם ולתקרות הזכאות.');
const pages=new Map();
function register(id,content,style='paper'){
 pages.set(String(id),{content,style});
}
register(1,cover(),'dark cover');
register(2,contents(),'dark contents');
[overview,israel,abroad].forEach((copy,i)=>register(i+3,track('סקירת נובמבר 2026',i+1,3,'2')+copy+foot('2')+(i===2?disclaimer():'')));
register('guide',guideCover,'dark welcome');
register('guide-2',guideMenu,'dark contents');
const fundTitle=tag('קופת גמל להשקעה');
function pathway(name,first,parts){
 parts.forEach((part,i)=>{
  const done=i===parts.length-1;
  register('guide-'+(first+i),track('הטבות ל'+name+' לשנת 2026',i+1,parts.length,'guide-2')+part+(done?callout(true,name):more('guide-'+(first+i+1)))+foot('guide-2'));
 });
}
pathway('גמלאים',3,[pensioner,fundTitle+lead('חיסכון גמיש ונזיל, עם אפשרות להטבת מס בגיל הפרישה')+savings,pensionPays]);
pathway('שכירים',6,[subhead('שכירים')+fundTitle+savings,employees]);
pathway('עצמאים',8,[subhead('עצמאים')+fundTitle+savings,studyFund,pensionFund]);
const main=document.getElementById('pages');
for(const [id,info] of pages){
 const section=document.createElement('section');
 section.dataset.page=id;section.className=info.style;
 section.hidden=true;
 section.innerHTML=info.content;
 section.querySelector('h1').tabIndex=-1;
 [...section.children].forEach((el,i)=>el.style.setProperty('--i',Math.min(i+1,11)));
 main.append(section);
 info.section=section;
}
const masthead=document.querySelector('header');
const edition=document.getElementById('edition');
function compactHeading(){
 masthead.classList.toggle('compact',document.body.classList.contains('day')||window.scrollY>105);
}
window.addEventListener('scroll',compactHeading,{passive:true});
let current;

// twelve ways to handle the card: turn, roll or tumble it to the right, left, up or down
const moves=['flip-y','roll-x','tumble-x','flip-x','roll-y','tumble-y'].flatMap(m=>[[m,1],[m,-1]]);
let deck=[],lastMove='';
function nextMove(){
 if(!deck.length)deck=moves.map(m=>[Math.random(),m]).sort((a,b)=>a[0]-b[0]).map(m=>m[1]);
 // never the same kind of move twice in a row
 const i=Math.max(0,deck.findIndex(m=>m[0]!==lastMove));
 const [move]=deck.splice(i,1);
 lastMove=move[0];
 return move;
}
function showPage(){
 const id=location.hash.slice(1), next=pages.get(id)||pages.get('1');
 if(next===current)return;

 const turn=()=>{
  const guide=id.startsWith('guide')&&pages.has(id);
  const dark=next.style.includes('dark');
  document.body.className=dark?'night':'day';
  edition.innerHTML=guide?'מדריך הפקדות <span>סוף 2026</span>':'סקירת שווקים <span>נובמבר 2026</span>';
  document.title=(guide?guideName:reportName)+' | '+agency;
  document.getElementById('contact').href=contactFor(guide?readGuide:readReport);
  if(current) current.section.hidden=true;
  next.section.hidden=false;
  if(current)next.section.querySelector('h1').focus({preventScroll:true});
  current=next;
  window.scrollTo(0,0);
  compactHeading();
 };
 // a postcard move between screens; without support, or with reduced motion, the screen simply changes
 if(!current||!document.startViewTransition||matchMedia('(prefers-reduced-motion:reduce)').matches){turn();return}
 const root=document.documentElement,[move,side]=nextMove();
 root.dataset.turn=move;
 root.style.setProperty('--s',side);
 root.style.setProperty('--head',masthead.offsetHeight+'px');
 const flip=document.startViewTransition(turn);
 flip.ready.catch(()=>{});flip.finished.catch(()=>{});
}
try{history.scrollRestoration='manual'}catch(e){}
window.addEventListener('hashchange',showPage);
window.addEventListener('pageshow',compactHeading);
showPage();
