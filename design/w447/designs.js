const PH='https://zwnmulmnvopclzcvytce.supabase.co/storage/v1/object/public/content-images/photos/web/2026-03-08-event-photo.jpg';
const b=(k,l)=>l.map((x,i)=>Object.assign({id:'b'+k+i},x));
module.exports={
volunteer_signup_ask:{name:'Ask them to fill in our form (English)',subject:'Ready for your first Sunday, {{first_name|friend}}?',preheader:'One short form, and you choose your Sunday and your role.',design:{v:1,source:'hub',blocks:b('askenx',[
{type:'hero',style:'cream',kicker:'Your volunteer application',lines:['Come and','serve with us'],gold:1,accent:'gold',moveE:true,doodle:'heart',lead:'Thank you for applying. One short form, and you choose the Sunday and the role that suit you.'},
{type:'text',text:'Hi {{first_name|there}},\n\nWe received your application through {{source}}{{wait_line|}}. We would love to have you with us.\n\nEvery second Sunday in Montreal, our volunteers share hot meals and good conversation with people in our community. No experience needed: the team shows you everything on the day.{{dates_line|}}'},
{type:'button',label:'Choose my Sunday',url:'https://welfareavenue.com/volunteer/',caption:'It takes about two minutes.'},
{type:'photo',src:PH,lib:'photo:187',link:'',alt:'More than fifteen smiling volunteers stand together in the square, some in green Welfare Avenue vests',caption:'Some of our Sunday crew, March 2026.'},
{type:'heading',text:'Find your role'},
{type:'list',items:[{lead:'Cooks',text:'make a dish for 30 to 35 people from our recipe book.'},{lead:'Drivers',text:'bring the food and the supplies to the serving.'},{lead:'Servers',text:'set up, serve, and take the time to talk with the people we serve.'}]},
{type:'text',text:'Your hours count for school and work.\n\nNot the right time any more? Reply and tell us. We read every message.'},
{type:'signoff',closing:'See you soon,',name:'The Welfare Avenue team',role:'',ps:''}])}},
volunteer_signup_ask_fr:{name:'Ask them to fill in our form (French)',subject:'Votre premier dimanche vous attend',preheader:'Un court formulaire, et vous choisissez votre dimanche et votre rôle.',design:{v:1,source:'hub',blocks:b('askfrx',[
{type:'hero',style:'cream',kicker:'Votre candidature bénévole',lines:['Venez','servir avec nous'],gold:1,accent:'gold',moveE:true,doodle:'heart',lead:'Merci d’avoir postulé. Un court formulaire, et vous choisissez le dimanche et le rôle qui vous conviennent.'},
{type:'text',text:'Bonjour {{first_name|}},\n\nNous avons reçu votre candidature par {{source}}{{wait_line|}}. Nous serions ravis de vous compter parmi nous.\n\nUn dimanche sur deux à Montréal, nos bénévoles partagent des repas chauds et de belles conversations avec les gens de notre communauté. Aucune expérience requise : l’équipe vous montre tout sur place.{{dates_line|}}'},
{type:'button',label:'Choisir mon dimanche',url:'https://welfareavenue.com/fr/benevolat/',caption:'Cela prend environ deux minutes.'},
{type:'photo',src:PH,lib:'photo:187',link:'',alt:'Plus de quinze bénévoles souriants ensemble sur la place, certains en dossard vert',caption:'Une partie de notre équipe du dimanche, mars 2026.'},
{type:'heading',text:'Trouvez votre rôle'},
{type:'list',items:[{lead:'En cuisine :',text:'préparer un plat pour 30 à 35 personnes à partir de notre livre de recettes.'},{lead:'Au volant :',text:'apporter la nourriture et le matériel sur place.'},{lead:'Au service :',text:'installer, servir et prendre le temps de jaser avec les gens.'}]},
{type:'text',text:'Vos heures comptent pour l’école et le travail.\n\nCe n’est plus le bon moment? Répondez-nous pour nous le dire. Nous lisons chaque message.'},
{type:'signoff',closing:'À bientôt,',name:'L’équipe de Welfare Avenue',role:'',ps:''}])}}};
