export const settingsSections = [
  {
    title: 'Your Account',
    data: [
      { id: '1', label: 'Edit Profile', icon: 'user', type: 'link', route: '/setting/edit-profile' },
      { id: '2', label: 'Security & Login', icon: 'shield', type: 'link', route: '/setting/security' },
    ],
  },
  {
    title: 'App Experience',
    data: [
      { id: '7', label: 'Language & Region', icon: 'globe', type: 'link', route: '/setting/language' },
    ],
  },
  {
    title: 'Support & Legal',
    data: [
      { id: '9', label: 'Help & Support', icon: 'help', type: 'link', route: '/setting/support' },
      { id: '10', label: 'Privacy Policy', icon: 'shieldOff', type: 'link', route: '/setting/privacy' },
      { id: '11', label: 'Terms of Service', icon: 'fileText', type: 'link', route: '/setting/terms' },
      { id: '12', label: 'Log out', icon: 'userX', type: 'action', actionName: 'logout', danger: true },
    ],
  },
];