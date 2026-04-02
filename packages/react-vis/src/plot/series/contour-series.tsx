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
import {contourDensity} from 'd3-contour';
import {geoPath} from 'd3-geo';
import {scaleLinear} from 'd3-scale';

import AbstractSeries from './abstract-series';
import Animation from 'animation';
import {ANIMATED_SERIES_PROPS} from 'utils/series-utils';
import {getCombinedClassName} from 'utils/styling-utils';
import {CONTINUOUS_COLOR_RANGE} from 'theme';

interface ContourDatum {
  x: number;
  y: number;
  value: number;
  [key: string]: number | string | boolean | undefined | null | object;
}

interface ContourSeriesProps {
  animation?: boolean | import('animation').AnimationStyle | null;
  bandwidth?: number;
  className?: string;
  colorRange?: string[];
  data?: ContourDatum[];
  innerHeight?: number;
  innerWidth?: number;
  marginLeft?: number;
  marginTop?: number;
  style?: React.CSSProperties;
}

const predefinedClassName = 'rv-xy-plot__series rv-xy-plot__series--contour';

function getDomain(data: Array<{value: number}>) {
  return data.reduce(
    (acc, row) => {
      return {
        min: Math.min(acc.min, row.value),
        max: Math.max(acc.max, row.value)
      };
    },
    {min: Infinity, max: -Infinity}
  );
}

class ContourSeries extends AbstractSeries {
  render() {
    const {
      animation,
      bandwidth,
      className,
      colorRange,
      data,
      innerHeight,
      innerWidth,
      marginLeft,
      marginTop,
      style
    } = this.props as ContourSeriesProps;

    if (!data || !innerWidth || !innerHeight) {
      return null;
    }

    if (animation) {
      return (
        <Animation {...(this.props as ContourSeriesProps)} animatedProps={ANIMATED_SERIES_PROPS}>
          <ContourSeries {...(this.props as ContourSeriesProps)} animation={null} />
        </Animation>
      );
    }

    const x = this._getAttributeFunctor('x') as (d: ContourDatum) => number;
    const y = this._getAttributeFunctor('y') as (d: ContourDatum) => number;

    const contouredData = (contourDensity<ContourDatum>()
      .x((d: ContourDatum) => x(d))
      .y((d: ContourDatum) => y(d))
      .size([innerWidth as number, innerHeight as number])
      .bandwidth((bandwidth ?? 40) as number) as any)(data as ContourDatum[]);

    const geo = geoPath() as (obj: any) => string | null;
    const contours = contouredData as Array<{value: number; [key: string]: any}>;
    const {min, max} = getDomain(contours);
    const colorScale = scaleLinear<string>()
      .domain([min, max])
      .range((colorRange || CONTINUOUS_COLOR_RANGE) as string[]);
    return (
      <g
        className={getCombinedClassName(predefinedClassName, className)}
        transform={`translate(${marginLeft},${marginTop})`}
      >
        {contours.map((polygon, index) => {
          const pathD = geo(polygon) ?? undefined;
          return (
            <path
              className="rv-xy-plot__series--contour-line"
              key={`rv-xy-plot__series--contour-line-${index}`}
              d={pathD}
              style={{
                fill: (colorScale(polygon.value) as unknown) as string,
                ...style
              }}
            />
          );
        })}
      </g>
    );
  }
}

ContourSeries.propTypes = {
  ...AbstractSeries.propTypes,
  animation: PropTypes.bool,
  bandwidth: PropTypes.number,
  className: PropTypes.string,
  marginLeft: PropTypes.number,
  marginTop: PropTypes.number,
  style: PropTypes.object
};

ContourSeries.defaultProps = {
  ...AbstractSeries.defaultProps,
  bandwidth: 40,
  style: {}
};

export default ContourSeries;
