<script lang="ts">
import PasswordField from "./PasswordField.svelte";
let {
  password = $bindable(""),
  confirmation = $bindable(""),
}: {
  password?: string;
  confirmation?: string;
} = $props();
</script>
<PasswordField
  label="New password"
  autocomplete="new-password"
  minlength={8}
  hint="Use at least eight characters."
  bind:value={password}
/>
<PasswordField
  label="Confirm password"
  name="confirm_password"
  autocomplete="new-password"
  minlength={8}
  bind:value={confirmation}
/>
