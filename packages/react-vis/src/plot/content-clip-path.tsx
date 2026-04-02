import React from 'react';

interface ContentClipPathProps {
  id?: string;
  innerWidth?: number;
  innerHeight?: number;
}

export default function ContentClipPath(props: ContentClipPathProps) {
  const {id = 'content-area', innerWidth = 0, innerHeight = 0} = props;
  return (
    <defs>
      <clipPath id={id}>
        <rect x={0} y={0} width={innerWidth} height={innerHeight} />
      </clipPath>
    </defs>
  );
}

(ContentClipPath as any).requiresSVG = true;
(ContentClipPath as any).displayName = 'ContentClipPath';
