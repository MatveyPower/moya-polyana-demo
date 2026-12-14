import { createPinia } from "pinia";
import { createApp } from "vue";
import { createVuetify } from "vuetify";
import { ru } from "vuetify/locale";
import "vuetify/styles";
import "@fontsource-variable/roboto";
import App from "./App";
import "./style.css";
const ui = createVuetify({
  locale: { locale: "ru", messages: { ru } },
  theme: { themes: { light: { colors: { primary: "#24663d" } } } },
  defaults: {
    VBtn: { variant: "text", elevation: 0 },
    VTextField: { variant: "outlined", density: "compact", hideDetails: true },
  },
});
createApp(App).use(createPinia()).use(ui).mount("#app");
