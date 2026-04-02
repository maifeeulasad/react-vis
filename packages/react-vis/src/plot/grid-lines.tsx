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

import {getAttributeScale} from 'utils/scales-utils';
import {getCombinedClassName} from 'utils/styling-utils';
import Animation, {AnimationPropType} from 'animation';

import {
  getTicksTotalFromSize,
  getTickValues,
  DIRECTION
} from '../utils/axis-utils';

const {VERTICAL, HORIZONTAL} = DIRECTION;

interface GridLinesProps {
  direction?: typeof VERTICAL | typeof HORIZONTAL;
  attr: string;
  width?: number;
  height?: number;
  top?: number;
  left?: number;
  style?: React.CSSProperties;
  tickValues?: Array<number | string>;
  tickTotal?: number;
  animation?: unknown;
  marginTop?: number;
  marginBottom?: number;
  marginLeft?: number;
  marginRight?: number;
  innerWidth?: number;
  innerHeight?: number;
  className?: string;
  [key: string]: any;
}

const propTypes = {
  direction: PropTypes.oneOf([VERTICAL, HORIZONTAL]),
  attr: PropTypes.string.isRequired,
  width: PropTypes.number,
  height: PropTypes.number,
  top: PropTypes.number,
  left: PropTypes.number,

  style: PropTypes.object,

  tickValues: PropTypes.arrayOf(
    PropTypes.oneOfType([PropTypes.number, PropTypes.string])
  ),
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

const defaultProps = {
  direction: VERTICAL
};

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

class GridLines extends PureComponent<GridLinesProps> {
  _getDefaultProps(): Partial<GridLinesProps> {
    const {
      innerWidth = 0,
      innerHeight = 0,
      marginTop = 0,
      marginLeft = 0,
      direction = VERTICAL
    } = this.props as GridLinesProps;
    return {
      left: marginLeft,
      top: marginTop,
      width: innerWidth,
      height: innerHeight,
      tickTotal: getTicksTotalFromSize(direction === VERTICAL ? innerWidth : innerHeight)
    };
  }

  render() {
    const {animation, className} = this.props as GridLinesProps;
    if (animation) {
      return (
        <Animation {...(this.props as any)} {...{animatedProps}}>
          <GridLines {...(this.props as any)} animation={null} />
        </Animation>
      );
    }

    const props: GridLinesProps = {
      ...this._getDefaultProps(),
      ...(this.props as GridLinesProps)
    };

    const {
      attr,
      direction = VERTICAL,
      width = 0,
      height = 0,
      style = {},
      tickTotal = 0,
      tickValues,
      top = 0,
      left = 0
    } = props;
    const isVertical = direction === VERTICAL;
    const tickXAttr = isVertical ? 'y' : 'x';
    const tickYAttr = isVertical ? 'x' : 'y';
    const length = isVertical ? height : width;

    const scale: ((v: any) => number) | null = getAttributeScale(props as any, attr) as any;
    const values = getTickValues(scale as any, tickTotal, tickValues);

    return (
      <g
        transform={`translate(${left},${top})`}
        className={getCombinedClassName('rv-xy-plot__grid-lines', className)}
      >
        {values.map((v, i) => {
          const pos = scale ? scale(v) : 0;
          const pathProps: Record<string, number> = {
            [`${tickYAttr}1`]: pos,
            [`${tickYAttr}2`]: pos,
            [`${tickXAttr}1`]: 0,
            [`${tickXAttr}2`]: length
          };
          return (
            <line
              {...pathProps}
              key={i}
              className="rv-xy-plot__grid-lines__line"
              style={style}
            />
          );
        })}
      </g>
    );
  }
}

(GridLines as any).displayName = 'GridLines';
(GridLines as any).defaultProps = defaultProps;
(GridLines as any).propTypes = propTypes;
(GridLines as any).requiresSVG = true;

export default GridLines;
