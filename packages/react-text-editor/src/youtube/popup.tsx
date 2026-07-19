import { EmbedPopup, type EmbedPopupConfig } from '../embed/popup.js';

const config: EmbedPopupConfig = {
  dialogLabel: 'Add YouTube video',
  inputLabel: 'YouTube URL',
  inputPlaceholder: 'Paste a YouTube link…',
  className: 'pm-youtube-popup',
};

/** The "Add YouTube video" popup: the shared tab-less embed popup, labelled. */
export function YouTubePopup(props: Omit<React.ComponentProps<typeof EmbedPopup>, 'config'>) {
  return <EmbedPopup config={config} {...props} />;
}
