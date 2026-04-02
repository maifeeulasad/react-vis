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

import React from 'react';

import PropTypes from 'prop-types';

import {ORIENTATION, getTickValues} from 'utils/axis-utils';
import {getAttributeScale} from 'utils/scales-utils';

const {LEFT, RIGHT, TOP, BOTTOM} = ORIENTATION;

type Orientation = (typeof ORIENTATION)[keyof typeof ORIENTATION];

export interface AxisTicksProps {
  attr?: string;
  orientation: Orientation;
  width: number;
  height: number;
  style?: any;
  tickFormat?: any;
  tickTotal?: number;
  tickValues?: any[];
  tickLabelAngle?: number;
  tickSize?: number;
  tickSizeInner?: number;
  tickSizeOuter?: number;
  tickPadding?: number;
}

const propTypes = {
  height: PropTypes.number.isRequired,
  orientation: PropTypes.oneOf([LEFT, RIGHT, TOP, BOTTOM]).isRequired,
  style: PropTypes.object,
  width: PropTypes.number.isRequired
};

const defaultProps = {
  style: {}
};

function _getTickFormatFn(scale: any, tickTotal: number, tickFormat: any) {
  return !tickFormat
    ? scale.tickFormat
      ? scale.tickFormat(tickTotal)
      : (v: any) => v
    : tickFormat;
}

class AxisTicks extends React.Component<AxisTicksProps> {
  /**
   * Check if axis ticks should be mirrored (for the right and top positions.
   * @returns {boolean} True if mirrored.
   * @private
   */
  _areTicksWrapped() {
    const {orientation} = this.props;
    return orientation === LEFT || orientation === TOP;
  }

  _getTickContainerPropsGetterFn() {
    if (this._isAxisVertical()) {
      return (pos: number) => {
        return {transform: `translate(0, ${pos})`};
      };
    }
    return (pos: number) => {
      return {transform: `translate(${pos}, 0)`};
    };
  }

  /**
   * Get attributes for the label of the tick.
   * @returns {Object} Object with properties.
   * @private
   */
  _getTickLabelProps() {
    const {orientation, tickLabelAngle} = this.props;
    const tickSize = this.props.tickSize ?? 0;
    const tickSizeOuter = this.props.tickSizeOuter ?? tickSize;
    const tickPadding = this.props.tickPadding ?? tickSize;

    // Assign the text orientation inside the label of the tick mark.
    let textAnchor;
    if (orientation === LEFT || (orientation === BOTTOM && tickLabelAngle)) {
      textAnchor = 'end';
    } else if (
      orientation === RIGHT ||
      (orientation === TOP && tickLabelAngle)
    ) {
      textAnchor = 'start';
    } else {
      textAnchor = 'middle';
    }

    // The label's position is translated to the given padding and then the
    // label is rotated to the given angle.
    const isVertical = this._isAxisVertical();
    const wrap = this._areTicksWrapped() ? -1 : 1;

    const labelOffset = wrap * (tickSizeOuter + tickPadding);
    const transform =
      (isVertical
        ? `translate(${labelOffset}, 0)`
        : `translate(0, ${labelOffset})`) +
      (tickLabelAngle ? ` rotate(${tickLabelAngle})` : '');

    // Set the vertical offset of the label according to the position of
    // the axis.
    const dy =
      orientation === TOP || tickLabelAngle
        ? '0'
        : orientation === BOTTOM
        ? '0.72em'
        : '0.32em';

    return {
      textAnchor,
      dy,
      transform
    };
  }

  /**
   * Get the props of the tick line.
   * @returns {Object} Props.
   * @private
   */
  _getTickLineProps() {
    const {
      tickSize = 0,
      tickSizeOuter = tickSize,
      tickSizeInner = tickSize
    } = this.props as Required<Pick<AxisTicksProps, 'tickSize' | 'tickSizeOuter' | 'tickSizeInner'>>;
    const isVertical = this._isAxisVertical();
    const tickXAttr = isVertical ? 'y' : 'x';
    const tickYAttr = isVertical ? 'x' : 'y';
    const wrap = this._areTicksWrapped() ? -1 : 1;
    return {
      [`${tickXAttr}1`]: 0,
      [`${tickXAttr}2`]: 0,
      [`${tickYAttr}1`]: -wrap * tickSizeInner,
      [`${tickYAttr}2`]: wrap * tickSizeOuter
    };
  }

  /**
   * Gets if the axis is vertical.
   * @returns {boolean} True if vertical.
   * @private
   */
  _isAxisVertical() {
    const {orientation} = this.props;
    return orientation === LEFT || orientation === RIGHT;
  }

  render() {
    const {
      attr,
      orientation,
      width,
      height,
      style,
      tickFormat,
      tickTotal,
      tickValues
    } = this.props;

    const x = orientation === LEFT ? width : 0;
    const y = orientation === TOP ? height : 0;

    const scale = attr ? getAttributeScale(this.props, attr) : null;

    const values = scale ? getTickValues(scale, tickTotal ?? 0, tickValues) : [];
    const tickFormatFn = scale ? _getTickFormatFn(scale, tickTotal ?? 0, tickFormat) : (v: any) => v;

    const translateFn = this._getTickContainerPropsGetterFn();
    const pathProps = this._getTickLineProps();
    const textProps = this._getTickLabelProps();

    const ticks = values.map((v, i) => {
      const pos = scale ? (scale as any)(v) : 0;
      const labelNode: any = tickFormatFn(v, i, scale, tickTotal ?? 0);
      const shouldRenderAsOwnNode =
        React.isValidElement(labelNode) &&
        !(typeof labelNode.type === 'string' && ['tspan', 'textPath'].includes(labelNode.type));
      const shouldAddProps = labelNode && typeof labelNode.type !== 'string';
      return (
        <g
          key={i}
          {...(translateFn(pos) as any)}
          className="rv-xy-plot__axis__tick"
          style={style}
        >
          <line
            {...pathProps}
            className="rv-xy-plot__axis__tick__line"
            style={{...style, ...style.line}}
          />
          {shouldRenderAsOwnNode ? (
            React.cloneElement(labelNode as any,
              shouldAddProps
                ? ({
                    ...textProps,
                    containerWidth: width,
                    tickCount: values.length
                  } as any)
                : undefined
            )
          ) : (
            <text
              {...(textProps as any)}
              className="rv-xy-plot__axis__tick__text"
              style={{...style, ...style.text}}
            >
              {labelNode}
            </text>
          )}
        </g>
      );
    });

    return (
      <g
        transform={`translate(${x}, ${y})`}
        className="rv-xy-plot__axis__ticks"
      >
        {ticks}
      </g>
    );
  }
}

(AxisTicks as any).defaultProps = defaultProps;
(AxisTicks as any).displayName = 'AxisTicks';
(AxisTicks as any).propTypes = propTypes;
(AxisTicks as any).requiresSVG = true;

export default AxisTicks;
