import { VBtn } from "vuetify/components";
import type { ButtonHTMLAttributes } from "vue";
// Vuetify forwards native button attributes but omits them from the JSX props.
export const Button = VBtn as new () => InstanceType<typeof VBtn> & {
  $props: ButtonHTMLAttributes;
};
