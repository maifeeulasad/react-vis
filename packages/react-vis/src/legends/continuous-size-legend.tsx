import React from 'react';
import PropTypes from 'prop-types';
import {getCombinedClassName} from 'utils/styling-utils';

export interface ContinuousSizeLegendProps {
  className?: string;
  circlesTotal?: number;
  endSize?: number;
  endTitle: string | number;
  height?: number;
  startSize?: number;
  startTitle: string | number;
  width?: number;
}

function ContinuousSizeLegend({
  startTitle,
  endTitle,
  startSize = 2,
  endSize = 20,
  circlesTotal = 10,
  height,
  width,
  className
}: ContinuousSizeLegendProps) {
  const circles: React.ReactNode[] = [];
  const step = (endSize - startSize) / (circlesTotal - 1);

  for (let i = 0; i < circlesTotal; i++) {
    const size = step * i + startSize;
    circles.push(
      <div
        key={i}
        className="rv-bubble"
        style={{
          width: size,
          height: size,
          borderRadius: size / 2
        }}
      />
    );
    // Add the separator in order to justify the content (otherwise the tags
    // will be stacked together without any margins around).
    circles.push(' ');
  }
  return (
    <div
      className={getCombinedClassName('rv-continuous-size-legend', className)}
      style={{width, height}}
    >
      <div className="rv-bubbles" style={{height: endSize}}>
        {circles}
        <div className="rv-spacer" />
      </div>
      <div className="rv-legend-titles">
        <span className="rv-legend-titles__left">{startTitle}</span>
        <span className="rv-legend-titles__right">{endTitle}</span>
      </div>
    </div>
  );
}

ContinuousSizeLegend.displayName = 'ContinuousSizeLegend';
ContinuousSizeLegend.propTypes = {
  className: PropTypes.string,
  circlesTotal: PropTypes.number,
  endSize: PropTypes.number,
  endTitle: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
  height: PropTypes.number,
  startSize: PropTypes.number,
  startTitle: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
  width: PropTypes.number
};

ContinuousSizeLegend.defaultProps = {
  circlesTotal: 10,
  className: '',
  endSize: 20,
  startSize: 2
};

export default ContinuousSizeLegend;
