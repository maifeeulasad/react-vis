// Copyright (c) 2016 Uber Technologies, Inc.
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

import {getAttributeScale} from 'utils/scales-utils';
import Animation, {AnimationPropType} from 'animation';

import {getTicksTotalFromSize, getTickValues} from '../utils/axis-utils';

interface CircularGridLinesProps {
  centerX?: number;
  centerY?: number;
  width?: number;
  height?: number;
  top?: number;
  left?: number;
  rRange?: [number, number] | number[];
  style?: React.CSSProperties;
  tickValues?: number[];
  tickTotal?: number;
  animation?: unknown;
  marginTop?: number;
  marginBottom?: number;
  marginLeft?: number;
  marginRight?: number;
  innerWidth?: number;
  innerHeight?: number;
}

const animatedProps = [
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
  'tickTotal'
];

class CircularGridLines extends PureComponent<CircularGridLinesProps> {
  _getDefaultProps(): Partial<CircularGridLinesProps> {
    const {innerWidth = 0, innerHeight = 0, marginTop = 0, marginLeft = 0} = this.props;
    return {
      left: marginLeft,
      top: marginTop,
      width: innerWidth,
      height: innerHeight,
      style: {},
      tickTotal: getTicksTotalFromSize(Math.min(innerWidth, innerHeight))
    };
  }

  render() {
    const {animation, centerX = 0, centerY = 0} = this.props;
    if (animation) {
      return (
        <Animation {...(this.props as any)} animatedProps={animatedProps}>
          <CircularGridLines {...(this.props as any)} animation={null} />
        </Animation>
      );
    }

    const props: CircularGridLinesProps = {
      ...this._getDefaultProps(),
      ...(this.props as CircularGridLinesProps)
    };

    const {tickTotal, tickValues, marginLeft = 0, marginTop = 0, rRange, style} = props;

    const xScale: ((v: any) => number) | null = getAttributeScale(props as any, 'x') as any;
    const yScale: ((v: any) => number) | null = getAttributeScale(props as any, 'y') as any;
    const tickTotalNum: number = tickTotal ?? 0;
    const values = getTickValues(xScale as any, tickTotalNum, tickValues);
    return (
      <g
        transform={`translate(${(xScale ? xScale(centerX) : 0) + marginLeft},${(yScale ? yScale(centerY) : 0) + marginTop})`}
        className="rv-xy-plot__circular-grid-lines"
      >
        {values.reduce((res: React.ReactNode[], value, index) => {
          const radius = xScale ? xScale(value) : 0;
          if (rRange && (radius < rRange[0] || radius > rRange[1])) {
            return res;
          }
          return res.concat([
            <circle
              {...{cx: 0, cy: 0, r: radius}}
              key={index}
              className="rv-xy-plot__circular-grid-lines__line"
              style={style}
            />
          ]);
        }, [])}
      </g>
    );
  }
}

(CircularGridLines as any).displayName = 'CircularGridLines';
(CircularGridLines as any).propTypes = {
  centerX: PropTypes.number,
  centerY: PropTypes.number,
  width: PropTypes.number,
  height: PropTypes.number,
  top: PropTypes.number,
  left: PropTypes.number,
  rRange: PropTypes.arrayOf(PropTypes.number),

  style: PropTypes.object,

  tickValues: PropTypes.arrayOf(PropTypes.number),
  tickTotal: PropTypes.number,

  animation: AnimationPropType,
  // generally supplied by xyplot
  marginTop: PropTypes.number,
  marginBottom: PropTypes.number,
  marginLeft: PropTypes.number,
  marginRight: PropTypes.number,
  innerWidth: PropTypes.number,
  innerHeight: PropTypes.number
};
(CircularGridLines as any).defaultProps = {
  centerX: 0,
  centerY: 0
};
(CircularGridLines as any).requiresSVG = true;

export default CircularGridLines;
