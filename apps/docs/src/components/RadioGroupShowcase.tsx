import type { FC } from 'react';
import { Radio, RadioGroup } from '@ontoui/react';
import { Demo } from './Demo';

const labelStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '8px',
  cursor: 'pointer',
};

export const GeneralDemo: FC = () => (
  <Demo>
    <RadioGroup defaultValue="ssd">
      <label style={labelStyle}>
        <Radio value="ssd" />
        SSD
      </label>
      <label style={labelStyle}>
        <Radio value="hdd" />
        HDD
      </label>
      <label style={labelStyle}>
        <Radio value="nvme" />
        NVMe
      </label>
    </RadioGroup>
  </Demo>
);

export const DisabledDemo: FC = () => (
  <Demo>
    <RadioGroup defaultValue="ssd" disabled>
      <label style={{ ...labelStyle, cursor: 'not-allowed' }}>
        <Radio value="ssd" />
        SSD
      </label>
      <label style={{ ...labelStyle, cursor: 'not-allowed' }}>
        <Radio value="hdd" />
        HDD
      </label>
    </RadioGroup>
  </Demo>
);
