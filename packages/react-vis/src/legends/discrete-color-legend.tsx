import React from 'react';
import PropTypes from 'prop-types';

import DiscreteColorLegendItem from 'legends/discrete-color-legend-item';
import {DISCRETE_COLOR_RANGE} from 'theme';
import {getCombinedClassName} from 'utils/styling-utils';

type DiscreteLegendItem =
  | string
  | React.ReactElement
  | {
      title: string | React.ReactElement;
      color?: string;
      disabled?: boolean;
      strokeDasharray?: string;
      strokeStyle?: string;
      strokeWidth?: number;
    };

export interface DiscreteColorLegendProps {
  className?: string;
  colors?: string[];
  height?: number;
  items: DiscreteLegendItem[];
  onItemClick?: (item: any, i: number, e?: any) => void;
  onItemMouseEnter?: (item: any, i: number, e?: any) => void;
  onItemMouseLeave?: (item: any, i: number, e?: any) => void;
  orientation?: 'vertical' | 'horizontal';
  style?: React.CSSProperties;
  width?: number;
}

function DiscreteColorLegend({
  className,
  colors = DISCRETE_COLOR_RANGE,
  height,
  items,
  onItemClick,
  onItemMouseEnter,
  onItemMouseLeave,
  orientation = 'vertical',
  style,
  width
}: DiscreteColorLegendProps) {
  return (
    <div
      className={getCombinedClassName(
        'rv-discrete-color-legend',
        orientation,
        className
      )}
      style={{width, height, ...style}}
    >
      {items.map((item, i) => {
        const title = (item as any).title ? (item as any).title : item;
        const color = (item as any).color ? (item as any).color : colors[i % colors.length];
        return (
          <DiscreteColorLegendItem
            title={title}
            color={color}
            strokeDasharray={(item as any).strokeDasharray}
            strokeStyle={(item as any).strokeStyle}
            strokeWidth={(item as any).strokeWidth}
            disabled={Boolean((item as any).disabled)}
            orientation={orientation}
            key={i}
            onClick={onItemClick ? (e: any) => onItemClick(item, i, e) : undefined}
            onMouseEnter={onItemMouseEnter ? (e: any) => onItemMouseEnter(item, i, e) : undefined}
            onMouseLeave={onItemMouseLeave ? (e: any) => onItemMouseLeave(item, i, e) : undefined}
          />
        );
      })}
    </div>
  );
}

DiscreteColorLegend.displayName = 'DiscreteColorLegend';

// keep runtime propTypes for JS consumers
DiscreteColorLegend.propTypes = {
  className: PropTypes.string,
  items: PropTypes.arrayOf(
    PropTypes.oneOfType([
      PropTypes.shape({
        title: PropTypes.oneOfType([PropTypes.string, PropTypes.element]).isRequired,
        color: PropTypes.string,
        disabled: PropTypes.bool
      }),
      PropTypes.string.isRequired,
      PropTypes.element
    ])
  ).isRequired,
  onItemClick: PropTypes.func,
  onItemMouseEnter: PropTypes.func,
  onItemMouseLeave: PropTypes.func,
  height: PropTypes.number,
  width: PropTypes.number,
  orientation: PropTypes.oneOf(['vertical', 'horizontal'])
};

DiscreteColorLegend.defaultProps = {
  className: '',
  colors: DISCRETE_COLOR_RANGE,
  orientation: 'vertical'
};

export default DiscreteColorLegend;
