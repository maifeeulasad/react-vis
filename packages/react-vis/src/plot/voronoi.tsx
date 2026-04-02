import React from 'react';
import PropTypes from 'prop-types';
import {voronoi} from 'd3-voronoi';

import {getAttributeFunctor} from 'utils/scales-utils';
import {getCombinedClassName} from 'utils/styling-utils';

const NOOP = (_?: any) => undefined;

interface VoronoiProps {
  className?: string;
  extent?: [[number, number], [number, number]];
  nodes: any[];
  onBlur?: (d?: any) => void;
  onClick?: (d?: any) => void;
  onMouseUp?: (d?: any) => void;
  onMouseDown?: (d?: any) => void;
  onHover?: (d?: any) => void;
  polygonStyle?: React.CSSProperties;
  style?: React.CSSProperties;
  x?: (d: any) => number;
  y?: (d: any) => number;
  [key: string]: any;
} 

// Find the index of the node at coordinates of a touch point
function getNodeIndex(evt: any): number {
  const {
    nativeEvent: {pageX, pageY}
  } = evt as any;
  const target = document.elementFromPoint(pageX, pageY);
  if (!target) {
    return -1;
  }
  const {parentNode} = target as Element & {parentNode: Node};
  return Array.prototype.indexOf.call(parentNode.childNodes, target);
}

function getExtent({innerWidth = 0, innerHeight = 0, marginLeft = 0, marginTop = 0}: {
  innerWidth?: number;
  innerHeight?: number;
  marginLeft?: number;
  marginTop?: number;
}): [[number, number], [number, number]] {
  return [
    [marginLeft, marginTop],
    [innerWidth + marginLeft, innerHeight + marginTop]
  ];
} 

function Voronoi(props: VoronoiProps) {
  const {
    className,
    extent,
    nodes,
    onBlur = NOOP,
    onClick = NOOP,
    onMouseUp = NOOP,
    onMouseDown = NOOP,
    onHover = NOOP,
    polygonStyle,
    style,
    x,
    y
  } = props;

  // Create accessors (fall back to simple x/y accessors)
  const xFn = (x as any) || getAttributeFunctor(props as any, 'x');
  const yFn = (y as any) || getAttributeFunctor(props as any, 'y');
  const xAccessor = typeof xFn === 'function' ? xFn : (d: any) => (d && (d.x as number)) || 0;
  const yAccessor = typeof yFn === 'function' ? yFn : (d: any) => (d && (d.y as number)) || 0;

  // Create a voronoi with each node center points
  const voronoiInstance: any = voronoi()
    .x(xAccessor)
    .y(yAccessor)
    .extent((extent as any) || getExtent(props as any));

  // Create an array of polygons corresponding to the cells in voronoi
  const polygons = voronoiInstance.polygons(nodes) || [];

  // Create helper function to handle special logic for touch events
  const handleTouchEvent = (handler?: (d?: any) => void) => (evt: any) => {
    if (!handler) return;
    evt.preventDefault();
    const index = getNodeIndex(evt);
    if (index > -1 && index < polygons.length) {
      const d = polygons[index];
      handler(d && d.data);
    }
  };

  return (
    <g
      className={getCombinedClassName(className, 'rv-voronoi')}
      style={style}
      // Because of the nature of how touch events, and more specifically touchmove
      // and how it differs from mouseover, we must manage touch events on the parent
      onTouchEnd={handleTouchEvent(onMouseUp)}
      onTouchStart={handleTouchEvent(onMouseDown)}
      onTouchMove={handleTouchEvent(onHover)}
      onTouchCancel={handleTouchEvent(onBlur)}
    >
      {polygons.map((d: any, i: number) =>
        d ? (
          <path
            className={`rv-voronoi__cell ${(d.data && d.data.className) || ''}`}
            d={`M${d.join('L')}Z`}
            onClick={() => onClick(d.data)}
            onMouseUp={() => onMouseUp(d.data)}
            onMouseDown={() => onMouseDown(d.data)}
            onMouseOver={() => onHover(d.data)}
            onMouseOut={() => onBlur(d.data)}
            fill="none"
            style={{
              pointerEvents: 'all',
              ...polygonStyle,
              ...(d.data && d.data.style)
            }}
            key={i}
          />
        ) : null
      )}
    </g>
  );
}

(Voronoi as any).requiresSVG = true;
(Voronoi as any).displayName = 'Voronoi';
(Voronoi as any).defaultProps = {
  className: '',
  onBlur: NOOP,
  onClick: NOOP,
  onHover: NOOP,
  onMouseDown: NOOP,
  onMouseUp: NOOP
};

(Voronoi as any).propTypes = {
  className: PropTypes.string,
  extent: PropTypes.arrayOf(PropTypes.arrayOf(PropTypes.number)),
  nodes: PropTypes.arrayOf(PropTypes.object).isRequired,
  onBlur: PropTypes.func,
  onClick: PropTypes.func,
  onHover: PropTypes.func,
  onMouseDown: PropTypes.func,
  onMouseUp: PropTypes.func,
  x: PropTypes.func,
  y: PropTypes.func
};

export default Voronoi;
