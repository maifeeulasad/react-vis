import React from 'react';
import PropTypes from 'prop-types';

import {CONTINUOUS_COLOR_RANGE} from 'theme';
import {getCombinedClassName} from 'utils/styling-utils';

export interface ContinuousColorLegendProps {
  className?: string;
  height?: number;
  endColor?: string;
  endTitle: string | number;
  midColor?: string;
  midTitle?: string | number;
  startColor?: string;
  startTitle: string | number;
  width?: number;
}

function ContinuousColorLegend({
  startColor = CONTINUOUS_COLOR_RANGE[0],
  midColor,
  endColor = CONTINUOUS_COLOR_RANGE[1],
  startTitle,
  midTitle,
  endTitle,
  height,
  width,
  className
}: ContinuousColorLegendProps) {
  const colors = [startColor];
  if (midColor) {
    colors.push(midColor);
  }
  colors.push(endColor);
  return (
    <div
      className={getCombinedClassName('rv-continuous-color-legend', className)}
      style={{width, height}}
    >
      <div
        className="rv-gradient"
        style={{background: `linear-gradient(to right, ${colors.join(',')})`}}
      />
      <div className="rv-legend-titles">
        <span className="rv-legend-titles__left">{startTitle}</span>
        <span className="rv-legend-titles__right">{endTitle}</span>
        {midTitle ? (
          <span className="rv-legend-titles__center">{midTitle}</span>
        ) : null}
      </div>
    </div>
  );
}

ContinuousColorLegend.displayName = 'ContinuousColorLegend';
ContinuousColorLegend.propTypes = {
  className: PropTypes.string,
  height: PropTypes.number,
  endColor: PropTypes.string,
  endTitle: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
  midColor: PropTypes.string,
  midTitle: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  startColor: PropTypes.string,
  startTitle: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
  width: PropTypes.number
};

ContinuousColorLegend.defaultProps = {
  className: '',
  startColor: CONTINUOUS_COLOR_RANGE[0],
  endColor: CONTINUOUS_COLOR_RANGE[1]
};

export default ContinuousColorLegend;
