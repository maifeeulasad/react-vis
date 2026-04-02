// Copyright (c) 2017 Uber Technologies, Inc.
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

import AbstractSeries from './abstract-series';
import Animation from 'animation';
import {ANIMATED_SERIES_PROPS} from 'utils/series-utils';
import {getCombinedClassName} from 'utils/styling-utils';

const predefinedClassName = 'rv-xy-plot__series rv-xy-plot__series--label';

type TextAnchor = 'start' | 'middle' | 'end' | string;

const getTextAnchor = (labelAnchorX?: string, leftOfMiddle?: boolean): TextAnchor => {
  return labelAnchorX ? labelAnchorX : leftOfMiddle ? 'start' : 'end';
};
const getDominantBaseline = (labelAnchorY?: string, aboveMiddle?: boolean): string => {
  return labelAnchorY
    ? labelAnchorY
    : aboveMiddle
    ? 'text-before-edge'
    : 'text-after-edge';
};

interface LabelDatum {
  x?: number | string;
  y?: number | string;
  angle?: number;
  radius?: number;
  label?: string;
  xOffset?: number;
  yOffset?: number;
  style?: React.CSSProperties;
  rotation?: number;
  [key: string]: any;
}

interface LabelSeriesProps {
  animation?: boolean;
  allowOffsetToBeReversed?: boolean;
  className?: string;
  data: LabelDatum[];
  _data?: LabelDatum[];
  getLabel?: (d: LabelDatum) => React.ReactNode;
  marginLeft?: number;
  marginTop?: number;
  rotation?: number;
  style?: React.CSSProperties;
  xRange: number[];
  yRange: number[];
  labelAnchorX?: string;
  labelAnchorY?: string;
}

class LabelSeries extends AbstractSeries {
  render() {
    const props = this.props as LabelSeriesProps;
    const {
      animation,
      allowOffsetToBeReversed,
      className,
      data,
      _data,
      getLabel = (d: LabelDatum) => d.label,
      marginLeft = 0,
      marginTop = 0,
      rotation = 0,
      style = {},
      xRange = [0, 0],
      yRange = [0, 0],
      labelAnchorX,
      labelAnchorY
    } = props;
    if (!data || data.length === 0) {
      return null;
    }

    if (animation) {
      return (
        <Animation {...(this.props as LabelSeriesProps)} animatedProps={ANIMATED_SERIES_PROPS}>
          <LabelSeries {...(this.props as LabelSeriesProps)} animation={null} _data={data} />
        </Animation>
      );
    }

    const xFunctor = this._getAttributeFunctor('x') as (d: LabelDatum) => number;
    const yFunctor = this._getAttributeFunctor('y') as (d: LabelDatum) => number;

    return (
      <g
        className={getCombinedClassName(predefinedClassName, className)}
        transform={`translate(${marginLeft},${marginTop})`}
        style={style}
      >
        {data.reduce((res: React.ReactNode[], d: LabelDatum, i: number) => {
          const {style: markStyle = {}, xOffset = 0, yOffset = 0} = d;
          if (!getLabel(d)) {
            return res;
          }
          const xVal = xFunctor(d);
          const yVal = yFunctor(d);
          const leftOfMiddle = xVal < (xRange[1] - xRange[0]) / 2;
          const aboveMiddle = yVal < Math.abs(yRange[1] - yRange[0]) / 2;

          const x =
            xVal +
            (allowOffsetToBeReversed && leftOfMiddle ? -1 : 1) * (xOffset || 0);
          const y =
            yVal +
            (allowOffsetToBeReversed && aboveMiddle ? -1 : 1) * (yOffset || 0);

          const hasRotationValueSet = d.rotation === 0 || d.rotation;
          const labelRotation = hasRotationValueSet ? d.rotation : rotation;
          const attrs: React.SVGProps<SVGTextElement> = {
            // cast to satisfy strict SVG prop unions for values coming from data or user props
            dominantBaseline: getDominantBaseline(labelAnchorY, aboveMiddle) as any,
            className: 'rv-xy-plot__series--label-text',
            onClick: e => this._valueClickHandler(d, e),
            onContextMenu: e => this._valueRightClickHandler(d, e),
            onMouseOver: e => this._valueMouseOverHandler(d, e),
            onMouseOut: e => this._valueMouseOutHandler(d, e),
            textAnchor: getTextAnchor(labelAnchorX, leftOfMiddle) as any,
            x,
            y,
            transform: `rotate(${labelRotation},${x},${y})`,
            ...(markStyle as any)
          };
          const textContent = getLabel(_data ? _data[i] : d);
          return res.concat([
            <text key={String(i)} {...attrs}>
              {textContent}
            </text>
          ]);
        }, [])}
      </g>
    );
  }
}

LabelSeries.propTypes = {
  animation: PropTypes.bool,
  allowOffsetToBeReversed: PropTypes.bool,
  className: PropTypes.string,
  data: PropTypes.arrayOf(
    PropTypes.shape({
      x: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
      y: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
      angle: PropTypes.number,
      radius: PropTypes.number,
      label: PropTypes.string,
      xOffset: PropTypes.number,
      yOffset: PropTypes.number,
      style: PropTypes.object
    })
  ).isRequired,
  marginLeft: PropTypes.number,
  marginTop: PropTypes.number,
  rotation: PropTypes.number,
  style: PropTypes.object,
  xRange: PropTypes.arrayOf(PropTypes.number),
  yRange: PropTypes.arrayOf(PropTypes.number),
  labelAnchorX: PropTypes.string,
  labelAnchorY: PropTypes.string
};
LabelSeries.defaultProps = {
  ...AbstractSeries.defaultProps,
  animation: false,
  rotation: 0,
  getLabel: (d: LabelDatum) => d.label
};
LabelSeries.displayName = 'LabelSeries';
export default LabelSeries;
