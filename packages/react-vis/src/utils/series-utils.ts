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

import AbstractSeries from 'plot/series/abstract-series';
import {DISCRETE_COLOR_RANGE, DEFAULT_OPACITY} from 'theme';

/**
 * Check if the component is series or not.
 * @param {React.ReactNode} child Component.
 * @returns {boolean} True if the child is series, false otherwise.
 */
export function isSeriesChild(child: React.ReactNode): child is React.ReactElement {
  if (!child || typeof child !== 'object') {
    return false;
  }
  const element = child as React.ReactElement;
  const {type} = element;
  // type can be a function/class or a string for intrinsic elements
  if (!type || typeof type === 'string') {
    return false;
  }
  const proto = (type as any).prototype;
  return proto && proto instanceof AbstractSeries;
}

/**
 * Get all series from the 'children' object of the component.
 * @param {React.ReactNode} children Children.
 * @returns {React.ReactElement[]} Array of series elements.
 */
export function getSeriesChildren(children: React.ReactNode): React.ReactElement[] {
  return React.Children.toArray(children).filter(
    child => child && isSeriesChild(child)
  ) as React.ReactElement[];
}

/**
 * Collect the map of repetitions of the series type for all children.
 * @param {Array} children Array of children.
 * @returns {{}} Map of repetitions where sameTypeTotal is the total amount and
 * sameTypeIndex is always 0.
 */
type SeriesTypeInfo = {
  sameTypeTotal: number;
  sameTypeIndex: number;
  clusters: Set<string | null>;
};

function collectSeriesTypesInfo(children: React.ReactNode): Record<string, SeriesTypeInfo> {
  const result: Record<string, SeriesTypeInfo> = {};
  const elems = React.Children.toArray(children).filter(isSeriesChild) as React.ReactElement[];
  elems.forEach(child => {
    const {displayName} = child.type as any;
    const {cluster} = child.props as any;
    if (!result[displayName]) {
      result[displayName] = {
        sameTypeTotal: 0,
        sameTypeIndex: 0,
        clusters: new Set()
      };
    }
    result[displayName].clusters.add(cluster ?? null);
    result[displayName].sameTypeTotal++;
  });
  return result;
}

/**
 * Check series to see if it has angular data that needs to be converted
 * @param {Array} data - an array of objects to check
 * @returns {Boolean} whether or not this series contains polar configuration
 */
function seriesHasAngleRadius(data: Array<Record<string, any>> = []): boolean {
  if (!data) {
    return false;
  }
  return data.some(row => Boolean(row && row.radius && row.angle));
}

/**
 * Possibly convert polar coordinates to x/y for computing domain
 * @param {Array} data - an array of objects to check
 * @param {String} attr - the property being checked
 * @returns {Boolean} whether or not this series contains polar configuration
 */
function prepareData(data: Array<Record<string, any>> = []): Array<Record<string, any>> {
  if (!seriesHasAngleRadius(data)) {
    return data;
  }

  return data.map(row => ({
    ...row,
    x: (row.radius as number) * Math.cos(row.angle as number),
    y: (row.radius as number) * Math.sin(row.angle as number)
  }));
}

/**
 * Collect the stacked data for all children in use. If the children don't have
 * the data (e.g. the child is invalid series or something else), then the child
 * is skipped.
 * Each next value of attr is equal to the previous value plus the difference
 * between attr0 and attr.
 * @param {Array} children Array of children.
 * @param {string} attr Attribute to stack by.
 * @returns {Array} New array of children for the series.
 */
export function getStackedData(children: React.ReactElement[], attrOrProps?: string | {stackBy?: string}): Array<Array<Record<string, any>> | null> {
  // Accept either an attribute name or a props object (older callers pass nextProps)
  const attr = typeof attrOrProps === 'string' ? attrOrProps : (attrOrProps && (attrOrProps as any).stackBy);
  const areSomeSeriesStacked = children.some(
    series => series && (series.props as any).stack
  );
  // It stores the last segment position added to each bar, separated by cluster.
  const latestAttrPositions: Record<string, Record<string, Record<string, Record<string, any>>>> = {};

  return children.reduce((accumulator: Array<Array<Record<string, any>> | null>, series: React.ReactElement | null) => {
    // Skip the children that are not series (e.g. don't have any data).
    if (!series) {
      accumulator.push(null);
      return accumulator;
    }
    const seriesType = (series.type as any).displayName as string;

    const {data, cluster = 'default', stack} = series.props as any;
    const preppedData = prepareData(data as Array<Record<string, any>>);

    if (
      !attr ||
      !preppedData ||
      !preppedData.length ||
      (areSomeSeriesStacked && !stack)
    ) {
      accumulator.push(preppedData as Array<Record<string, any>>);
      return accumulator;
    }

    const attr0 = `${attr}0`;
    const baseAttr = attr === 'y' ? 'x' : 'y';

    accumulator.push(
      (preppedData as Array<Record<string, any>>).map(d => {
        if (!latestAttrPositions[cluster]) {
          latestAttrPositions[cluster] = {} as Record<string, Record<string, any>>;
        }
        if (!latestAttrPositions[cluster][seriesType]) {
          latestAttrPositions[cluster][seriesType] = {} as Record<string, any>;
        }

        const key = String(d[baseAttr]);
        const prevD = latestAttrPositions[cluster][seriesType][key];
        // It is the first segment of a bar.
        if (!prevD) {
          latestAttrPositions[cluster][seriesType][key] = {
            [attr0]: d[attr0],
            [attr]: d[attr]
          };

          return {...d};
        }

        // Calculate the position of the next segment in a bar.
        const nextD = {
          ...d,
          [attr0]: prevD[attr],
          [attr]: prevD[attr] + (d[attr] || 0) - (d[attr0] || 0)
        };

        latestAttrPositions[cluster][seriesType][key] = {
          [attr0]: nextD[attr0],
          [attr]: nextD[attr]
        };

        return nextD;
      })
    );

    return accumulator;
  }, [] as Array<Array<Record<string, any>> | null>);
}

/**
 * Get the list of series props for a child.
 * @param {Array} children Array of all children.
 * @returns {Array} Array of series props for each child. If a child is not a
 * series, than it's undefined.
 */
interface DerivedSeriesProps extends Record<string, unknown> {
  sameTypeTotal: number;
  sameTypeIndex: number;
  clusters: string[];
  seriesIndex?: number;
  _colorValue?: string;
  _opacityValue?: number;
  cluster?: string;
}

export function getSeriesPropsFromChildren(children: React.ReactNode): Array<DerivedSeriesProps | undefined> {
  const result: Array<DerivedSeriesProps | undefined> = [];
  const seriesTypesInfo = collectSeriesTypesInfo(children);
  let seriesIndex = 0;
  const _opacityValue = DEFAULT_OPACITY;
  React.Children.forEach(children, child => {
    let props: DerivedSeriesProps | undefined;
    if (isSeriesChild(child)) {
      const seriesTypeInfo = seriesTypesInfo[(child.type as any).displayName];
      const _colorValue =
        DISCRETE_COLOR_RANGE[seriesIndex % DISCRETE_COLOR_RANGE.length];
      // convert clusters Set -> array and pick numeric props explicitly
      props = {
        sameTypeTotal: seriesTypeInfo.sameTypeTotal,
        sameTypeIndex: seriesTypeInfo.sameTypeIndex,
        clusters: Array.from(seriesTypeInfo.clusters) as string[],
        seriesIndex,
        _colorValue,
        _opacityValue
      } as DerivedSeriesProps;
      seriesTypeInfo.sameTypeIndex++;
      seriesIndex++;
      const c = (child.props as any).cluster;
      if (c) {
        props.cluster = c;
        // Using Array.from() so we can use .indexOf
        props.clusters = Array.from(seriesTypeInfo.clusters) as string[];
        props.sameTypeTotal = props.clusters.length;
        props.sameTypeIndex = props.clusters.indexOf(c);
      }
    }
    result.push(props);
  });
  return result;
}

/**
 * Find the max radius value from the nodes to be rendered after they have been
 * transformed into an array
 * @param {Array} data - the tree data after it has been broken into a iterable
 * it is an array of objects!
 * @returns {number} the maximum value in coordinates for the radial variable
 */
export function getRadialDomain(data: Array<{radius?: number}>): number {
  return data.reduce((res: number, row) => Math.max(row.radius ?? 0, res), 0);
}

export const ANIMATED_SERIES_PROPS = [
  'xRange',
  'xDomain',
  'x',
  'yRange',
  'yDomain',
  'y',
  'colorRange',
  'colorDomain',
  'color',
  'opacityRange',
  'opacityDomain',
  'opacity',
  'strokeRange',
  'strokeDomain',
  'stroke',
  'fillRange',
  'fillDomain',
  'fill',
  'width',
  'height',
  'marginLeft',
  'marginTop',
  'marginRight',
  'marginBottom',
  'data',
  'angleDomain',
  'angleRange',
  'angle',
  'radiusDomain',
  'radiusRange',
  'radius',
  'innerRadiusDomain',
  'innerRadiusRange',
  'innerRadius'
];

export function getStackParams(props: { _stackBy?: string; valuePosAttr?: string; cluster?: string; sameTypeTotal?: number; sameTypeIndex?: number; }) {
  const {_stackBy, valuePosAttr, cluster} = props;
  let {sameTypeTotal = 1, sameTypeIndex = 0} = props;

  // If bars are stacked, but not clustering, override `sameTypeTotal` and
  // `sameTypeIndex` such that bars are stacked and not staggered.
  if (_stackBy === valuePosAttr && !cluster) {
    sameTypeTotal = 1;
    sameTypeIndex = 0;
  }
  return {sameTypeTotal, sameTypeIndex};
}
