import React from 'react';
import PropTypes from 'prop-types';

import AbstractSeries from './series/abstract-series';
import {getAttributeScale} from 'utils/scales-utils';
import {getCombinedClassName} from 'utils/styling-utils';

// Local helper types
type NativeEventLike = {type: string; pageX?: number; pageY?: number; offsetX?: number; offsetY?: number};

interface DrawArea {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

interface HighlightState {
  dragging: boolean;
  brushArea: DrawArea;
  brushing: boolean;
  startLocX: number;
  startLocY: number;
  dragArea: DrawArea | null;
}

interface HighlightProps {
  enableX?: boolean;
  enableY?: boolean;
  highlightWidth?: number;
  highlightHeight?: number;
  innerWidth?: number;
  innerHeight?: number;
  marginLeft?: number;
  marginRight?: number;
  marginTop?: number;
  marginBottom?: number;
  onBrushStart?: (e: React.SyntheticEvent) => void;
  onDragStart?: (e: React.SyntheticEvent) => void;
  onBrushEnd?: (area: Record<string, unknown> | null) => void;
  onDragEnd?: (area: Record<string, unknown> | null) => void;
  onBrush?: (area: Record<string, unknown> | null) => void;
  onDrag?: (area: Record<string, unknown> | null) => void;
  drag?: boolean;
  color?: string;
  className?: string;
  highlightX?: number;
  highlightY?: number;
  opacity?: number;
} 

function getLocs(evt: NativeEventLike) {
  const xLoc = evt.type === 'touchstart' ? evt.pageX ?? 0 : evt.offsetX ?? 0;
  const yLoc = evt.type === 'touchstart' ? evt.pageY ?? 0 : evt.offsetY ?? 0;
  return {xLoc, yLoc};
}

class Highlight extends AbstractSeries {
  state: HighlightState = {
    dragging: false,
    brushArea: {top: 0, right: 0, bottom: 0, left: 0},
    brushing: false,
    startLocX: 0,
    startLocY: 0,
    dragArea: null
  };

  _getDrawArea(xLoc: number, yLoc: number): DrawArea {
    const {startLocX, startLocY} = this.state;
    const {
      enableX = true,
      enableY = true,
      highlightWidth,
      highlightHeight,
      innerWidth = 0,
      innerHeight = 0,
      marginLeft = 0,
      marginRight = 0,
      marginBottom = 0,
      marginTop = 0
    } = this.props as HighlightProps;
    const plotHeight = innerHeight + marginTop + marginBottom;
    const plotWidth = innerWidth + marginLeft + marginRight;
    const touchWidth = highlightWidth ?? plotWidth;
    const touchHeight = highlightHeight ?? plotHeight;

    return {
      bottom: enableY ? Math.max(startLocY, yLoc) : touchHeight,
      right: enableX ? Math.max(startLocX, xLoc) : touchWidth,
      left: enableX ? Math.min(xLoc, startLocX) : 0,
      top: enableY ? Math.min(yLoc, startLocY) : 0
    };
  }

  _getDragArea(xLoc: number, yLoc: number): DrawArea {
    const {enableX = true, enableY = true} = this.props as HighlightProps;
    const {startLocX, startLocY, dragArea} = this.state;

    if (!dragArea) return {top: 0, right: 0, bottom: 0, left: 0};

    return {
      bottom: dragArea.bottom + (enableY ? yLoc - startLocY : 0),
      left: dragArea.left + (enableX ? xLoc - startLocX : 0),
      right: dragArea.right + (enableX ? xLoc - startLocX : 0),
      top: dragArea.top + (enableY ? yLoc - startLocY : 0)
    };
  }

  _clickedOutsideDrag(xLoc: number, yLoc: number): boolean {
    const {enableX = true, enableY = true} = this.props as HighlightProps;
    const {
      dragArea,
      brushArea: {left, right, top, bottom}
    } = this.state;
    const clickedOutsideDragX = !!dragArea && (xLoc < left || xLoc > right);
    const clickedOutsideDragY = !!dragArea && (yLoc < top || yLoc > bottom);
    if (enableX && enableY) {
      return clickedOutsideDragX || clickedOutsideDragY;
    }
    if (enableX) {
      return clickedOutsideDragX;
    }
    if (enableY) {
      return clickedOutsideDragY;
    }
    return true;
  }

  _convertAreaToCoordinates(brushArea: DrawArea): Record<string, unknown> {
    // NOTE only continuous scales are supported for brushing/getting coordinates back
    const {enableX = true, enableY = true, marginLeft = 0, marginTop = 0} = this.props as HighlightProps;
    const xScale: any = getAttributeScale(this.props, 'x');
    const yScale: any = getAttributeScale(this.props, 'y');

    // Ensure that users wishes are being respected about which scales are evaluated
    // this is specifically enabled to ensure brushing on mixed categorical and linear
    // charts will run as expected

    if (enableX && enableY) {
      return {
        bottom: yScale.invert(brushArea.bottom),
        left: xScale.invert(brushArea.left - marginLeft),
        right: xScale.invert(brushArea.right - marginLeft),
        top: yScale.invert(brushArea.top)
      };
    }

    if (enableY) {
      return {
        bottom: yScale.invert(brushArea.bottom - marginTop),
        top: yScale.invert(brushArea.top - marginTop)
      };
    }

    if (enableX) {
      return {
        left: xScale.invert(brushArea.left - marginLeft),
        right: xScale.invert(brushArea.right - marginLeft)
      };
    }

    return {};
  }

  startBrushing(e: React.MouseEvent | React.TouchEvent) {
    const {onBrushStart, onDragStart, drag} = this.props as HighlightProps;
    const {dragArea} = this.state;
    const {xLoc, yLoc} = getLocs((e as any).nativeEvent as NativeEventLike);

    const startArea = (dragging: boolean, resetDrag: boolean) => {
      const emptyBrush: DrawArea = {
        bottom: yLoc,
        left: xLoc,
        right: xLoc,
        top: yLoc
      };
      this.setState({
        dragging,
        brushArea: dragArea && !resetDrag ? dragArea : emptyBrush,
        brushing: !dragging,
        startLocX: xLoc,
        startLocY: yLoc
      });
    };

    const clickedOutsideDrag = this._clickedOutsideDrag(xLoc, yLoc);
    if ((drag && !dragArea) || !drag || clickedOutsideDrag) {
      startArea(false, clickedOutsideDrag);

      if (onBrushStart) {
        onBrushStart(e as React.SyntheticEvent);
      }
      return;
    }

    if (drag && dragArea) {
      startArea(true, clickedOutsideDrag);
      if (onDragStart) {
        onDragStart(e as React.SyntheticEvent);
      }
    }
  }

  stopBrushing(_event?: React.SyntheticEvent) {
    const {brushing, dragging, brushArea} = this.state;
    // Quickly short-circuit if the user isn't brushing in our component
    if (!brushing && !dragging) {
      return;
    }
    const {onBrushEnd, onDragEnd, drag} = this.props as HighlightProps;
    const noHorizontal = Math.abs(brushArea.right - brushArea.left) < 5;
    const noVertical = Math.abs(brushArea.top - brushArea.bottom) < 5;
    // Invoke the callback with null if the selected area was < 5px
    const isNulled = noVertical || noHorizontal;
    // Clear the draw area
    this.setState({
      brushing: false,
      dragging: false,
      brushArea: drag ? brushArea : {top: 0, right: 0, bottom: 0, left: 0},
      startLocX: 0,
      startLocY: 0,
      dragArea: (drag && !isNulled && brushArea) || null
    });

    if (brushing && onBrushEnd) {
      onBrushEnd(!isNulled ? this._convertAreaToCoordinates(brushArea) : null);
    }

    if (drag && onDragEnd) {
      onDragEnd(!isNulled ? this._convertAreaToCoordinates(brushArea) : null);
    }
  }

  onBrush(e: React.MouseEvent | React.TouchEvent) {
    const {onBrush, onDrag, drag} = this.props as HighlightProps;
    const {brushing, dragging} = this.state;
    const {xLoc, yLoc} = getLocs((e as any).nativeEvent as NativeEventLike);
    if (brushing) {
      const brushArea = this._getDrawArea(xLoc, yLoc);
      this.setState({brushArea});

      if (onBrush) {
        onBrush(this._convertAreaToCoordinates(brushArea));
      }
    }

    if (drag && dragging) {
      const brushArea = this._getDragArea(xLoc, yLoc);
      this.setState({brushArea});
      if (onDrag) {
        onDrag(this._convertAreaToCoordinates(brushArea));
      }
    }
  }

  render() {
    const {
      color = 'rgb(77, 182, 172)',
      className = '',
      highlightHeight,
      highlightWidth,
      highlightX,
      highlightY,
      innerWidth = 0,
      innerHeight = 0,
      marginLeft = 0,
      marginRight = 0,
      marginTop = 0,
      marginBottom = 0,
      opacity = 0.3
    } = this.props as HighlightProps;
    const {
      brushArea: {left, right, top, bottom}
    } = this.state;

    let leftPos = 0;
    if (typeof highlightX === 'number') {
      const xScale: any = getAttributeScale(this.props, 'x');
      leftPos = xScale ? xScale(highlightX) : 0;
    }

    let topPos = 0;
    if (typeof highlightY === 'number') {
      const yScale: any = getAttributeScale(this.props, 'y');
      topPos = yScale ? yScale(highlightY) : 0;
    }

    const plotWidth = marginLeft + marginRight + innerWidth;
    const plotHeight = marginTop + marginBottom + innerHeight;
    const touchWidth = highlightWidth ?? plotWidth;
    const touchHeight = highlightHeight ?? plotHeight;

    return (
      <g
        transform={`translate(${leftPos}, ${topPos})`}
        className={getCombinedClassName(className, 'rv-highlight-container')}
      >
        <rect
          className="rv-mouse-target"
          fill="black"
          opacity="0"
          x="0"
          y="0"
          width={Math.max(touchWidth, 0)}
          height={Math.max(touchHeight, 0)}
          onMouseDown={(e) => this.startBrushing(e)}
          onMouseMove={(e) => this.onBrush(e)}
          onMouseUp={(e) => this.stopBrushing(e)}
          onMouseLeave={(e) => this.stopBrushing(e)}
          // preventDefault() so that mouse event emulation does not happen
          onTouchEnd={(e) => {
            e.preventDefault();
            this.stopBrushing(e as unknown as React.SyntheticEvent);
          }}
          onTouchCancel={(e) => {
            e.preventDefault();
            this.stopBrushing(e as unknown as React.SyntheticEvent);
          }}
          onContextMenu={(e) => e.preventDefault()}
          onContextMenuCapture={(e) => e.preventDefault()}
        />
        <rect
          className="rv-highlight"
          pointerEvents="none"
          opacity={opacity}
          fill={color}
          x={left}
          y={top}
          width={Math.min(Math.max(0, right - left), touchWidth)}
          height={Math.min(Math.max(0, bottom - top), touchHeight)}
        />
      </g>
    );
  }
}

(Highlight as unknown as {displayName?: string}).displayName = 'HighlightOverlay';
Highlight.defaultProps = {
  color: 'rgb(77, 182, 172)',
  className: '',
  enableX: true,
  enableY: true,
  opacity: 0.3
};

Highlight.propTypes = {
  ...AbstractSeries.propTypes,
  enableX: PropTypes.bool,
  enableY: PropTypes.bool,
  highlightHeight: PropTypes.number,
  highlightWidth: PropTypes.number,
  highlightX: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  highlightY: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onBrushStart: PropTypes.func,
  onDragStart: PropTypes.func,
  onBrush: PropTypes.func,
  onDrag: PropTypes.func,
  onBrushEnd: PropTypes.func,
  onDragEnd: PropTypes.func
};

export default Highlight;
