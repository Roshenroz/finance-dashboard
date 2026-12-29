// Public configuration. No secrets and no company data here: the ids only work for a signed-in company account with access.
// The sign-in returns through the main screen's address, which is already registered; MSAL then goes back to this page.
window.CFG = {
  clientId: "e3fd9490-c4be-4975-8c1f-8756be0a5097",
  tenantId: "d339c356-8196-4c1d-beef-49d432cbfb53",
  redirectUri: "https://roshenroz.github.io/",
  scopes: ["User.Read", "Files.ReadWrite.All"],   // the same as in the other dashboards, so one sign-in serves all of them
  driveId: "b!qP_ZVmLkL0ye5-0tabv7WLm_zJhIo9ZOgjWdiPkfKSZ4VuT0ScnmQavyLtw8bmVu", itemId: "01XL42YJSF2FJZ3AS75NEJ4APWGH5YA7WC",
};
