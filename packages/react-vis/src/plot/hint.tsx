// Copyright (c) 2016 - 2017 Uber Technologies, Inc.
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in
// all copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
// THE SOFTWARE.

import React, {PureComponent} from 'react';
import PropTypes from 'prop-types';

import {transformValueToString} from 'utils/data-utils';
import {getAttributeFunctor} from 'utils/scales-utils';
import {getCombinedClassName} from 'utils/styling-utils';

// Types for Hint component
export type HintValue = Record<string, unknown>;

export type Align = {
  horizontal?:
    | typeof ALIGN.AUTO
    | typeof ALIGN.LEFT
    | typeof ALIGN.RIGHT
    | typeof ALIGN.LEFT_EDGE
    | typeof ALIGN.RIGHT_EDGE;
  vertical?:
    | typeof ALIGN.AUTO
    | typeof ALIGN.TOP
    | typeof ALIGN.BOTTOM
    | typeof ALIGN.TOP_EDGE
    | typeof ALIGN.BOTTOM_EDGE;
};

interface HintStyle {
  content?: React.CSSProperties;
  row?: React.CSSProperties;
  title?: React.CSSProperties;
  value?: React.CSSProperties;
}

interface HintProps {
  marginTop?: number;
  marginLeft?: number;
  marginRight?: number;
  marginBottom?: number;
  innerWidth?: number;
  innerHeight?: number;
  scales?: Record<string, unknown>;
  value?: HintValue;
  format?: (v?: HintValue) => Array<{title?: string; value?: string}>;
  style?: HintStyle;
  className?: string;
  align?: Align;
  getAlignStyle?: (align: {horizontal: string; vertical: string}, x?: number, y?: number) => Record<string, unknown>;
  orientation?: string;
} 

/*
 * Hint provides two options for placement of hint:
 * a) around a data point in one of four quadrants (imagine the point bisected
 *    by two axes -vertical, horizontal- creating 4 quadrants around a data
 *    point).
 * b) **New** pin to an edge of chart/plot area and position along that edge
 *    using data point's other dimension value.
 *
 * To support these two options, deprecate one Hint props (orientation) with two
 * new Hint align prop object (horizontal, vertical) with following values:
 *
 *   horizontal: auto, left, right, leftEdge, rightEdge
 *   vertical: auto, bottom, top, bottomEdge, topEdge
 *
 * Thus, the following ALIGN constants are the values for horizontal
 * and vertical
 */
const ALIGN = {
  AUTO: 'auto',
  LEFT: 'left',
  RIGHT: 'right',
  LEFT_EDGE: 'leftEdge',
  RIGHT_EDGE: 'rightEdge',
  BOTTOM: 'bottom',
  TOP: 'top',
  BOTTOM_EDGE: 'bottomEdge',
  TOP_EDGE: 'topEdge'
};

/**
 * For backwards support, retain the ORIENTATION prop constants
 */
const ORIENTATION = {
  BOTTOM_LEFT: 'bottomleft',
  BOTTOM_RIGHT: 'bottomright',
  TOP_LEFT: 'topleft',
  TOP_RIGHT: 'topright'
};

/**
 * Default format function for the value.
 * @param {Object} value Value.
 * @returns {Array} title-value pairs.
 */
function defaultFormat(value?: HintValue) {
  if (!value) return [];
  return Object.keys(value).map(function getProp(key) {
    const v = (value as Record<string, unknown>)[key];
    if (typeof v === 'number' || v instanceof Date) {
      return {title: key, value: transformValueToString(v as number | Date)};
    }
    return {title: key, value: String(v)};
  });
}

class Hint extends PureComponent<HintProps> {
  static displayName?: string;
  static ORIENTATION?: typeof ORIENTATION;
  static ALIGN?: typeof ALIGN;

  static get defaultProps() {
    return {
      format: defaultFormat,
      align: {
        horizontal: ALIGN.AUTO,
        vertical: ALIGN.AUTO
      },
      style: {}
    };
  }

  static get propTypes() {
    return {
      marginTop: PropTypes.number,
      marginLeft: PropTypes.number,
      innerWidth: PropTypes.number,
      innerHeight: PropTypes.number,
      scales: PropTypes.object,
      value: PropTypes.object,
      format: PropTypes.func,
      style: PropTypes.object,
      className: PropTypes.string,
      align: PropTypes.shape({
        horizontal: PropTypes.oneOf([
          ALIGN.AUTO,
          ALIGN.LEFT,
          ALIGN.RIGHT,
          ALIGN.LEFT_EDGE,
          ALIGN.RIGHT_EDGE
        ]),
        vertical: PropTypes.oneOf([
          ALIGN.AUTO,
          ALIGN.BOTTOM,
          ALIGN.TOP,
          ALIGN.BOTTOM_EDGE,
          ALIGN.TOP_EDGE
        ])
      }),
      getAlignStyle: PropTypes.func,
      orientation: PropTypes.oneOf([
        ORIENTATION.BOTTOM_LEFT,
        ORIENTATION.BOTTOM_RIGHT,
        ORIENTATION.TOP_LEFT,
        ORIENTATION.TOP_RIGHT
      ])
    };
  }

  /**
   * Obtain align object with horizontal and vertical settings
   * but convert any AUTO values to the non-auto ALIGN depending on the
   * values of x and y.
   * @param {number} x X value.
   * @param {number} y Y value.
   * @returns {Object} Align object w/ horizontal, vertical prop strings.
   * @private
   */
  _getAlign(x?: number, y?: number) {
    const {
      innerWidth = 0,
      innerHeight = 0,
      orientation,
      align
    } = this.props as HintProps;
    const horizontal = align?.horizontal ?? ALIGN.AUTO;
    const vertical = align?.vertical ?? ALIGN.AUTO;
    let result = orientation ? this._mapOrientationToAlign(orientation) : {horizontal, vertical};
    if (!result) {
      result = {horizontal, vertical};
    }
    if (horizontal === ALIGN.AUTO) {
      result.horizontal = typeof x === 'number' && x > innerWidth / 2 ? ALIGN.LEFT : ALIGN.RIGHT;
    }
    if (vertical === ALIGN.AUTO) {
      result.vertical = typeof y === 'number' && y > innerHeight / 2 ? ALIGN.TOP : ALIGN.BOTTOM;
    }
    return result;
  }

  /**
   * Get the class names from align values.
   * @param {Object} align object with horizontal and vertical prop strings.
   * @returns {string} Class names.
   * @private
   */
  _getAlignClassNames(align: {horizontal: string; vertical: string}) {
    const {orientation} = this.props as HintProps;
    const orientationClass = orientation ? `rv-hint--orientation-${orientation}` : '';
    return `${orientationClass} rv-hint--horizontalAlign-${align.horizontal} rv-hint--verticalAlign-${align.vertical}`;
  }

  /**
   * Get a CSS mixin for a proper positioning of the element.
   * @param {Object} align object with horizontal and vertical prop strings.
   * @param {number} x X position.
   * @param {number} y Y position.
   * @returns {Object} Object, that may contain `left` or `right, `top` or
   * `bottom` properties.
   * @private
   */
  _getAlignStyle(align: {horizontal: string; vertical: string}, x?: number, y?: number): Record<string, unknown> {
    return {
      ...this._getXCSS(align.horizontal, x),
      ...this._getYCSS(align.vertical, y)
    };
  }

  /**
   * Get the bottom coordinate of the hint.
   * When y undefined or null, edge case, pin bottom.
   * @param {number} y Y.
   * @returns {{bottom: *}} Mixin.
   * @private
   */
  _getCSSBottom(y?: number): Record<string, number> {
    if (y === undefined || y === null) {
      return {bottom: 0};
    }

    const {innerHeight = 0, marginBottom = 0} = this.props as HintProps;
    return {bottom: marginBottom + innerHeight - y};
  }

  /**
   * Get the left coordinate of the hint.
   * When x undefined or null, edge case, pin left.
   * @param {number} x X.
   * @returns {{left: *}} Mixin.
   * @private
   */
  _getCSSLeft(x?: number): Record<string, number> {
    if (x === undefined || x === null) {
      return {left: 0};
    }

    const {marginLeft = 0} = this.props as HintProps;
    return {left: marginLeft + x};
  }

  /**
   * Get the right coordinate of the hint.
   * When x undefined or null, edge case, pin right.
   * @param {number} x X.
   * @returns {{right: *}} Mixin.
   * @private
   */
  _getCSSRight(x?: number): Record<string, number> {
    if (x === undefined || x === null) {
      return {right: 0};
    }

    const {innerWidth = 0, marginRight = 0} = this.props as HintProps;
    return {right: marginRight + innerWidth - x};
  }

  /**
   * Get the top coordinate of the hint.
   * When y undefined or null, edge case, pin top.
   * @param {number} y Y.
   * @returns {{top: *}} Mixin.
   * @private
   */
  _getCSSTop(y?: number): Record<string, number> {
    if (y === undefined || y === null) {
      return {top: 0};
    }

    const {marginTop = 0} = this.props as HintProps;
    return {top: marginTop + y};
  }

  /**
   * Get the position for the hint and the appropriate class name.
   * @returns {{style: Object, positionClassName: string}} Style and className for the
   * hint.
   * @private
   */
  _getPositionInfo() {
    const {value, getAlignStyle} = this.props as HintProps;

    const xFn = getAttributeFunctor(this.props, 'x') as ((d: unknown) => number) | null;
    const yFn = getAttributeFunctor(this.props, 'y') as ((d: unknown) => number) | null;
    const x = xFn ? xFn(value as any) : undefined;
    const y = yFn ? yFn(value as any) : undefined;

    let align = this._getAlign(x, y) as {horizontal: string; vertical: string} | undefined;
    if (!align) align = {horizontal: ALIGN.AUTO, vertical: ALIGN.AUTO};

    return {
      position: getAlignStyle ? getAlignStyle(align, x, y) : this._getAlignStyle(align, x, y),
      positionClassName: this._getAlignClassNames(align)
    };
  }

  _getXCSS(horizontal: string, x?: number): Record<string, number> {
    // obtain xCSS
    switch (horizontal) {
      case ALIGN.LEFT_EDGE:
        // this pins x to left edge
        return this._getCSSLeft(undefined);
      case ALIGN.RIGHT_EDGE:
        // this pins x to left edge
        return this._getCSSRight(undefined);
      case ALIGN.LEFT:
        // this places hint text to the left of center, so set its right edge
        return this._getCSSRight(x);
      case ALIGN.RIGHT:
      default:
        // this places hint text to the right of center, so set its left edge
        // default case should not be possible but if it happens set to RIGHT
        return this._getCSSLeft(x);
    }
  }

  _getYCSS(verticalAlign: string, y?: number): Record<string, number> {
    // obtain yCSS
    switch (verticalAlign) {
      case ALIGN.TOP_EDGE:
        // this pins x to top edge
        return this._getCSSTop(undefined);
      case ALIGN.BOTTOM_EDGE:
        // this pins x to bottom edge
        return this._getCSSBottom(undefined);
      case ALIGN.BOTTOM:
        // this places hint text to the bottom of center, so set its top edge
        return this._getCSSTop(y);
      case ALIGN.TOP:
      default:
        // this places hint text to the top of center, so set its bottom edge
        // default case should not be possible but if it happens set to BOTTOM
        return this._getCSSBottom(y);
    }
  }

  _mapOrientationToAlign(orientation: string): {horizontal: string; vertical: string} | undefined {
    // TODO: print warning that this feature is deprecated and support will be
    // removed in next major release.
    switch (orientation) {
      case ORIENTATION.BOTTOM_LEFT:
        return {horizontal: ALIGN.LEFT, vertical: ALIGN.BOTTOM};
      case ORIENTATION.BOTTOM_RIGHT:
        return {horizontal: ALIGN.RIGHT, vertical: ALIGN.BOTTOM};
      case ORIENTATION.TOP_LEFT:
        return {horizontal: ALIGN.LEFT, vertical: ALIGN.TOP};
      case ORIENTATION.TOP_RIGHT:
        return {horizontal: ALIGN.RIGHT, vertical: ALIGN.TOP};
      default:
        // fall back to horizontalAlign, verticalAlign that are either
        // provided or defaulted to AUTO.  So, don't change things
        return undefined;
    }
  }

  render() {
    const {value, format, children, style = {}, className} = this.props as HintProps & {children?: React.ReactNode};

    const {position, positionClassName} = this._getPositionInfo();
    const formatted = (format ? format(value) : []) || [];

    return (
      <div
        className={getCombinedClassName('rv-hint', positionClassName, className)}
        style={{...(style as React.CSSProperties), ...(position as React.CSSProperties), position: 'absolute'}}
      >
        {children ? (
          children
        ) : (
          <div className="rv-hint__content" style={style.content}>
            {formatted.map((formattedProp, i) => (
              <div key={`rv-hint${i}`} style={style.row}>
                <span className="rv-hint__title" style={style.title}>{formattedProp.title}</span>
                {': '}
                <span className="rv-hint__value" style={style.value}>{formattedProp.value}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }
}

(Hint as unknown as {displayName?: string}).displayName = 'Hint';
(Hint as unknown as {ORIENTATION?: typeof ORIENTATION}).ORIENTATION = ORIENTATION;
(Hint as unknown as {ALIGN?: typeof ALIGN}).ALIGN = ALIGN;

export default Hint;
