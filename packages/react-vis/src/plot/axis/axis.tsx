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

import Animation from 'animation';
import {ORIENTATION, getTicksTotalFromSize} from 'utils/axis-utils';
import {getAttributeScale} from 'utils/scales-utils';
import {getCombinedClassName} from 'utils/styling-utils';

import AxisLine from './axis-line';
import AxisTicks from './axis-ticks';
import AxisTitle from './axis-title';

type Orientation = (typeof ORIENTATION)[keyof typeof ORIENTATION];

export interface AxisProps {
  orientation?: Orientation;
  attr: string;
  attrAxis?: string;
  width?: number;
  height?: number;
  top?: number;
  left?: number;
  title?: string;
  style?: any;
  className?: string;
  hideTicks?: boolean;
  hideLine?: boolean;
  on0?: boolean;
  tickLabelAngle?: number;
  tickSize?: number;
  tickSizeInner?: number;
  tickSizeOuter?: number;
  tickPadding?: number;
  tickValues?: any[];
  tickFormat?: any;
  tickTotal?: number;
  marginTop?: number;
  marginBottom?: number;
  marginLeft?: number;
  marginRight?: number;
  innerWidth?: number;
  innerHeight?: number;
  animation?: any;
  position?: any;
}

const defaultAnimatedProps = [
  'xRange',
  'yRange',
  'xDomain',
  'yDomain',
  'width',
  'height',
  'marginLeft',
  'marginTop',
  'marginRight',
  'marginBottom',
  'tickSize',
  'tickTotal',
'tickSizeInner',
  'tickSizeOuter'
];

const {LEFT, RIGHT, TOP, BOTTOM} = ORIENTATION;

const propTypes = {
  orientation: PropTypes.oneOf([LEFT, RIGHT, TOP, BOTTOM]),
  attr: PropTypes.string.isRequired,
  attrAxis: PropTypes.string,
  width: PropTypes.number,
  height: PropTypes.number,
  top: PropTypes.number,
  left: PropTypes.number,
  title: PropTypes.string,

  style: PropTypes.object,

  className: PropTypes.string,
  hideTicks: PropTypes.bool,
  hideLine: PropTypes.bool,
  on0: PropTypes.bool,
  tickLabelAngle: PropTypes.number,
  tickSize: PropTypes.number,
  tickSizeInner: PropTypes.number,
  tickSizeOuter: PropTypes.number,
  tickPadding: PropTypes.number,
  tickValues: PropTypes.arrayOf(
    PropTypes.oneOfType([PropTypes.number, PropTypes.string])
  ),
  tickFormat: PropTypes.func,
  tickTotal: PropTypes.number,

  // Not expected to be used by the users.
  // TODO: Add underscore to these properties later.
  marginTop: PropTypes.number,
  marginBottom: PropTypes.number,
  marginLeft: PropTypes.number,
  marginRight: PropTypes.number,
  innerWidth: PropTypes.number,
  innerHeight: PropTypes.number
};

const defaultProps = {
  className: '',
  on0: false,
  style: {},
  tickSize: 6,
  tickPadding: 8,
  orientation: BOTTOM
};

const predefinedClassName = 'rv-xy-plot__axis';
const VERTICAL_CLASS_NAME = 'rv-xy-plot__axis--vertical';
const HORIZONTAL_CLASS_NAME = 'rv-xy-plot__axis--horizontal';

class Axis extends PureComponent<AxisProps> {
  /**
   * Define the default values depending on the data passed from the outside.
   * @returns {*} Object of default properties.
   * @private
   */
  _getDefaultAxisProps() {
    const {
      innerWidth,
      innerHeight,
      marginTop,
      marginBottom,
      marginLeft,
      marginRight,
      orientation
    } = this.props as AxisProps;
    if (orientation === BOTTOM) {
      return {
        tickTotal: getTicksTotalFromSize(innerWidth ?? 0),
        top: (innerHeight ?? 0) + (marginTop ?? 0),
        left: marginLeft ?? 0,
        width: innerWidth ?? 0,
        height: marginBottom ?? 0
      };
    } else if (orientation === TOP) {
      return {
        tickTotal: getTicksTotalFromSize(innerWidth ?? 0),
        top: 0,
        left: marginLeft ?? 0,
        width: innerWidth ?? 0,
        height: marginTop ?? 0
      };
    } else if (orientation === LEFT) {
      return {
        tickTotal: getTicksTotalFromSize(innerHeight ?? 0),
        top: marginTop ?? 0,
        left: 0,
        width: marginLeft ?? 0,
        height: innerHeight ?? 0
      };
    }
    return {
      tickTotal: getTicksTotalFromSize(innerHeight ?? 0),
      top: marginTop ?? 0,
      left: (marginLeft ?? 0) + (innerWidth ?? 0),
      width: marginRight ?? 0,
      height: innerHeight ?? 0
    };
  }

  render() {
    const {animation} = this.props;

    if (animation) {
      const animatedProps = animation.nonAnimatedProps
        ? defaultAnimatedProps.filter(
            prop => animation.nonAnimatedProps.indexOf(prop) < 0
          )
        : defaultAnimatedProps;

      return (
        <Animation {...this.props} {...{animatedProps}}>
          <Axis {...this.props} animation={null} />
        </Animation>
      );
    }

    const props = {
      ...this._getDefaultAxisProps(),
      ...this.props
    };

    const {
      attrAxis,
      className,
      height,
      hideLine,
      hideTicks,
      left,
      marginTop,
      on0,
      orientation,
      position,
      style,
      title,
      top,
      width
    } = props;
    const isVertical = orientation === LEFT || orientation === RIGHT;
    const axisClassName = isVertical ? VERTICAL_CLASS_NAME : HORIZONTAL_CLASS_NAME;

    let leftPos = left;
    let topPos = top;
    if (on0) {
      const scale = attrAxis ? getAttributeScale(props as any, attrAxis) : null;
      if (scale) {
        if (isVertical) {
          leftPos = Number(scale(0));
        } else {
          topPos = (marginTop ?? 0) + Number(scale(0));
        }
      }
    }

    return (
      <g
        transform={`translate(${leftPos},${topPos})`}
        className={getCombinedClassName(
          predefinedClassName,
          axisClassName,
          className
        )}
        style={style}
      >
        {!hideLine && (
          <AxisLine
            height={height ?? 0}
            width={width ?? 0}
            orientation={orientation as any}
            style={{...style, ...style.line}}
          />
        )}
        {!hideTicks && (
          <AxisTicks {...(props as any)} style={{...style, ...style.ticks}} />
        )}
        {title ? (
          <AxisTitle
            position={position}
            title={title}
            height={height ?? 0}
            width={width ?? 0}
            style={{...style, ...style.title}}
            orientation={orientation as any}
          />
        ) : null}
      </g>
    );
  }
}

(Axis as any).displayName = 'Axis';
(Axis as any).propTypes = propTypes;
(Axis as any).defaultProps = defaultProps;
(Axis as any).requiresSVG = true;

export default Axis;
