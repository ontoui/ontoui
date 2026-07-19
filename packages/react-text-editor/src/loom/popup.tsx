import { EmbedPopup, type EmbedPopupConfig } from '../embed/popup.js';

const config: EmbedPopupConfig = {
  dialogLabel: 'Add Loom video',
  inputLabel: 'Loom URL',
  inputPlaceholder: 'Paste a Loom link…',
  className: 'pm-loom-popup',
};

/** The "Add Loom video" popup: the shared tab-less embed popup, labelled. */
export function LoomPopup(props: Omit<React.ComponentProps<typeof EmbedPopup>, 'config'>) {
  return <EmbedPopup config={config} {...props} />;
}
