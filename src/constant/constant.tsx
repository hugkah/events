export const drawerMenu = [
   {icone:'home',label:'home',navigateTo:'Home',type:'font-awesome'},
   {icone:'user-edit',label:'Profile',navigateTo:'profile',type:'font-awesome-5'},
   {icone:'settings',label:'Paramettre',navigateTo:'setting',type:'feather'},
   {icone:'envelope',label:'Nous-contactez',navigateTo:'contactez',type:'font-awesome'},
   {icone:'log-out',label:'Déconnexion',navigateTo:'logout',type:'feather'}
   
]

export const eventsData = [
  {
    id: '1',
    nom: 'Concert de Rock',
    adresse: '123 Rue de la Musique, Paris',
    date: '15 NOV',
    image: require('../img/paster.jpg'),
    liked: false,
    categorie: 'Musique',
    userId: 'user-1',
  },
  {
    id: '2',
    nom: 'Festival de Jazz',
    adresse: '456 Avenue du Swing, Lyon',
    date: '20 NOV',
    image:   require('../img/paster1.jpg'),
    liked: true,
    categorie: 'Musique',
    userId: 'user-2',
    authorizedUsers: ['user-1'],
  },
  {
    id: '3',
    nom: 'Exposition d\'Art Moderne',
    adresse: '789 Boulevard des Arts, Marseille',
    date: '25 NOV',
    image: require('../img/paster.jpg'),
    liked: false,
    categorie: 'Art',
    userId: 'user-1',
  },
  {
    id: '4',
    nom: 'Spectacle de Danse',
    adresse: '101 Place de la Danse, Lille',
    date: '30 NOV',
    image: require('../img/paster1.jpg'),
    liked: true,
    categorie: 'Spectacle',
    userId: 'user-2',
  },
];

export const usersData = [
  { id: 'user-1', name: 'John Doe', email: 'john.doe@example.com' },
  { id: 'user-2', name: 'Jane Smith', email: 'jane.smith@example.com' },
  { id: 'user-3', name: 'Peter Jones', email: 'peter.jones@example.com' },
];