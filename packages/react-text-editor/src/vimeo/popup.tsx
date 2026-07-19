import { EmbedPopup, type EmbedPopupConfig } from '../embed/popup.js';

const config: EmbedPopupConfig = {
  dialogLabel: 'Add Vimeo video',
  inputLabel: 'Vimeo URL',
  inputPlaceholder: 'Paste a Vimeo link…',
  className: 'pm-vimeo-popup',
};

/** The "Add Vimeo video" popup: the shared tab-less embed popup, labelled. */
export function VimeoPopup(props: Omit<React.ComponentProps<typeof EmbedPopup>, 'config'>) {
  return <EmbedPopup config={config} {...props} />;
}
