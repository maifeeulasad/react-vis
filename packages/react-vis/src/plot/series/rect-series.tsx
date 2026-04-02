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

import Animation from 'animation';
import {ANIMATED_SERIES_PROPS} from 'utils/series-utils';
import {getCombinedClassName} from 'utils/styling-utils';

import AbstractSeries from './abstract-series';

const predefinedClassName = 'rv-xy-plot__series rv-xy-plot__series--rect';

type SeriesDatum = Record<string, unknown>;

interface AnimationSpec {
  nonAnimatedProps?: string[];
}

interface RectSeriesProps {
  animation?: AnimationSpec | boolean | null;
  className?: string;
  data?: SeriesDatum[];
  linePosAttr?: string;
  lineSizeAttr?: string;
  valuePosAttr?: string;
  valueSizeAttr?: string;
  marginLeft?: number;
  marginTop?: number;
  style?: React.CSSProperties;
  color?: string;
}

class RectSeries extends AbstractSeries {
  props!: RectSeriesProps;
  static get propTypes() {
    return {
      ...AbstractSeries.propTypes,
      linePosAttr: PropTypes.string,
      valuePosAttr: PropTypes.string,
      lineSizeAttr: PropTypes.string,
      valueSizeAttr: PropTypes.string
    } as any;
  }

  render() {
    const {
      animation,
      className,
      data,
      linePosAttr,
      lineSizeAttr,
      marginLeft,
      marginTop,
      style,
      valuePosAttr
    } = this.props;

    if (!data) {
      return null;
    }

    if (animation) {
      return (
        <Animation {...this.props} animatedProps={ANIMATED_SERIES_PROPS}>
          <RectSeries {...this.props} animation={null} />
        </Animation>
      );
    }

    const lineFunctor = this._getAttributeFunctor(linePosAttr as string) as (d: SeriesDatum) => number;
    const line0Functor = this._getAttr0Functor(linePosAttr as string) as (d: SeriesDatum) => number;
    const valueFunctor = this._getAttributeFunctor(valuePosAttr as string) as (d: SeriesDatum) => number;
    const value0Functor = this._getAttr0Functor(valuePosAttr as string) as (d: SeriesDatum) => number;
    const fillFunctor = (this._getAttributeFunctor('fill') || this._getAttributeFunctor('color')) as ((d: SeriesDatum) => string | undefined) | undefined;
    const strokeFunctor = (this._getAttributeFunctor('stroke') || this._getAttributeFunctor('color')) as ((d: SeriesDatum) => string | undefined) | undefined;
    const opacityFunctor = this._getAttributeFunctor('opacity') as ((d: SeriesDatum) => number | undefined) | undefined;

    return (
      <g
        className={getCombinedClassName(predefinedClassName, className)}
        transform={`translate(${marginLeft || 0},${marginTop || 0})`}
      >
        {data.map((d: SeriesDatum, i: number) => {
          const linePos = line0Functor(d);
          const valuePos = Math.min(value0Functor(d), valueFunctor(d));
          const lineSize = Math.abs(lineFunctor(d) - line0Functor(d));
          const valueSize = Math.abs(-value0Functor(d) + valueFunctor(d));

          const x = valuePosAttr === 'x' ? valuePos : linePos;
          const y = valuePosAttr === 'y' ? valuePos : linePos;
          const height = lineSizeAttr === 'height' ? lineSize : valueSize;
          const width = lineSizeAttr === 'width' ? lineSize : valueSize;

          const styleAttr: React.CSSProperties = {
            ...(style || {}),
            opacity: opacityFunctor ? opacityFunctor(d) : undefined,
            stroke: strokeFunctor ? strokeFunctor(d) : undefined,
            fill: fillFunctor ? fillFunctor(d) : undefined
          };

          return (
            <rect
              key={String(i)}
              style={styleAttr}
              x={x as number}
              y={y as number}
              width={width as number}
              height={height as number}
              onClick={(e: React.MouseEvent) => this._valueClickHandler(d, e)}
              onContextMenu={(e: React.MouseEvent) => this._valueRightClickHandler(d, e)}
              onMouseOver={(e: React.MouseEvent) => this._valueMouseOverHandler(d, e)}
              onMouseOut={(e: React.MouseEvent) => this._valueMouseOutHandler(d, e)}
            />
          );
        })}
      </g>
    );
  }
}

RectSeries.displayName = 'RectSeries';

export default RectSeries;
