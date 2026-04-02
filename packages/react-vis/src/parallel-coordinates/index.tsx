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

import React, {Component} from 'react';
import PropTypes from 'prop-types';
import {scaleLinear} from 'd3-scale';
import {format} from 'd3-format';

import {AnimationPropType} from 'animation';
import XYPlot from 'plot/xy-plot';
import {DISCRETE_COLOR_RANGE} from 'theme';
import {
  MarginPropType,
  getInnerDimensions,
  DEFAULT_MARGINS
} from 'utils/chart-utils';
import {getCombinedClassName} from 'utils/styling-utils';
import LineSeries from 'plot/series/line-series';
import LineMarkSeries from 'plot/series/line-mark-series';
import LabelSeries from 'plot/series/label-series';
import DecorativeAxis from 'plot/axis/decorative-axis';

import Highlight from 'plot/highlight';

interface Domain {
  name: string;
  domain: number[];
  tickFormat?: (t: number) => string;
  getValue?: (row: any) => number;
}

interface ParallelProps {
  animation?: any;
  brushing?: boolean;
  children?: React.ReactNode;
  className?: string;
  colorType?: string;
  colorRange?: string[];
  data: any[];
  domains: Domain[];
  height: number;
  hideInnerMostValues?: boolean;
  margin?: any;
  onMouseLeave?: (e?: any) => void;
  onMouseEnter?: (e?: any) => void;
  style?: any;
  showMarks?: boolean;
  tickFormat?: (v: number) => string;
  width: number;
}

interface ParallelState {
  brushFilters: Record<string, any>;
}

const predefinedClassName = 'rv-parallel-coordinates-chart';
const DEFAULT_FORMAT = format('.2r');
/**
 * Generate axes for each of the domains
 * @param {Object} props
 - props.animation {Boolean}
 - props.domains {Array} array of object specifying the way each axis is to be plotted
 - props.style {object} style object for the whole chart
 - props.tickFormat {Function} formatting function for axes
 * @return {Array} the plotted axis components
 */
function getAxes(props: Pick<ParallelProps, 'animation' | 'domains' | 'style' | 'tickFormat'>) {
  const {animation, domains, style, tickFormat} = props;
  return domains.map((domain, index) => {
    const sortedDomain = domain.domain;

    const domainTickFormat = (t: number) => {
      return domain.tickFormat ? domain.tickFormat(t) : (tickFormat as any)(t);
    };

    return (
      <DecorativeAxis
        animation={animation}
        key={`${index}-axis`}
        axisStart={{x: domain.name, y: 0}}
        axisEnd={{x: domain.name, y: 1}}
        axisDomain={sortedDomain}
        numberOfTicks={5}
        tickValue={domainTickFormat}
        style={style.axes}
      />
    );
  });
}

/**
 * Generate labels for the ends of the axes
 * @param {Object} props
 - props.domains {Array} array of object specifying the way each axis is to be plotted
 - props.style {object} style object for just the labels
 * @return {Array} the prepped data for the labelSeries
 */
function getLabels(props: Pick<ParallelProps, 'domains' | 'style'>) {
  const {domains, style} = props;
  return domains.map(domain => {
    return {
      x: domain.name,
      y: 1.1,
      label: domain.name,
      style
    };
  });
}

/**
 * Generate the actual lines to be plotted
 * @param {Object} props
 - props.animation {Boolean}
 - props.data {Array} array of object specifying what values are to be plotted
 - props.domains {Array} array of object specifying the way each axis is to be plotted
 - props.style {object} style object for the whole chart
 - props.showMarks {Bool} whether or not to use the line mark series
 * @return {Array} the plotted axis components
 */
function getLines(props: Pick<ParallelProps, 'animation' | 'colorRange' | 'domains' | 'data' | 'style' | 'showMarks'> & {brushFilters: Record<string, any>}) {
  const {
    animation,
    brushFilters,
    colorRange,
    domains,
    data,
    style,
    showMarks
  } = props;
  const scales: Record<string, any> = domains.reduce((acc: Record<string, any>, {domain, name}) => {
    acc[name] = scaleLinear()
      .domain(domain)
      .range([0, 1]);
    return acc;
  }, {});

  const colorRangeLocal = colorRange || DISCRETE_COLOR_RANGE;

  return data.map((row: any, rowIndex: number) => {
    let withinFilteredRange = true;
    const mappedData = domains.map(domain => {
      const {getValue, name} = domain;

      const yVal = scales[name](getValue ? getValue(row) : row[name]);
      const filter = brushFilters[name];
      if (filter && (yVal < filter.min || yVal > filter.max)) {
        withinFilteredRange = false;
      }
      return {x: name, y: yVal};
    });
    const selectedName = `${predefinedClassName}-line`;
    const unselectedName = `${selectedName} ${predefinedClassName}-line-unselected`;
    const lineProps: any = {
      animation,
      className: withinFilteredRange ? selectedName : unselectedName,
      key: `${rowIndex}-polygon`,
      data: mappedData,
      color: row.color || colorRangeLocal[rowIndex % colorRangeLocal.length],
      style: {...style.lines, ...(row.style || {})}
    };
    if (!withinFilteredRange) {
      lineProps.style = {
        ...lineProps.style,
        ...style.deselectedLineStyle
      };
    }
    return showMarks ? (
      <LineMarkSeries {...lineProps} />
    ) : (
      <LineSeries {...lineProps} />
    );
  });
}

class ParallelCoordinates extends Component<ParallelProps, ParallelState> {
  state: ParallelState = {
    brushFilters: {}
  };

  static displayName = 'ParallelCoordinates';
  static propTypes = {
    animation: AnimationPropType,
    brushing: PropTypes.bool,
    className: PropTypes.string,
    colorType: PropTypes.string,
    colorRange: PropTypes.arrayOf(PropTypes.string),
    data: PropTypes.arrayOf(PropTypes.object).isRequired,
    domains: PropTypes.arrayOf(
      PropTypes.shape({
        name: PropTypes.string.isRequired,
        domain: PropTypes.arrayOf(PropTypes.number).isRequired,
        tickFormat: PropTypes.func
      })
    ).isRequired,
    height: PropTypes.number.isRequired,
    margin: MarginPropType,
    style: PropTypes.shape({
      axes: PropTypes.object,
      labels: PropTypes.object,
      lines: PropTypes.object
    }),
    showMarks: PropTypes.bool,
    tickFormat: PropTypes.func,
    width: PropTypes.number.isRequired
  };

  static defaultProps = {
    className: '',
    colorType: 'category',
    colorRange: DISCRETE_COLOR_RANGE,
    style: {
      axes: {
        line: {},
        ticks: {},
        text: {}
      },
      labels: {
        fontSize: 10,
        textAnchor: 'middle'
      },
      lines: {
        strokeWidth: 1,
        strokeOpacity: 1
      },
      deselectedLineStyle: {
        strokeOpacity: 0.1
      }
    },
    tickFormat: DEFAULT_FORMAT
  };

  render() {
    const {brushFilters} = this.state;
    const {
      animation,
      brushing,
      className,
      children,
      data,
      domains,
      height,
      margin,
      showMarks,
      style,
      width
    } = this.props as ParallelProps;

    const colorRange = (this.props.colorRange || DISCRETE_COLOR_RANGE) as string[];
    const tickFormat = this.props.tickFormat || DEFAULT_FORMAT;
    const onMouseLeave = this.props.onMouseLeave;
    const onMouseEnter = this.props.onMouseEnter;

    const axes = getAxes({
      domains,
      animation,
      style,
      tickFormat
    });

    const lines = getLines({
      animation,
      brushFilters,
      colorRange,
      domains,
      data,
      showMarks,
      style
    });
    const labelSeries = (
      <LabelSeries
        animation
        key={className}
        className={`${predefinedClassName}-label`}
        data={getLabels({domains, style: style.labels})}
      />
    );

    const {marginLeft, marginRight} = getInnerDimensions(
      this.props,
      DEFAULT_MARGINS
    );
    return (
      <XYPlot
        height={height}
        width={width}
        margin={margin}
        dontCheckIfEmpty
        className={getCombinedClassName(className, predefinedClassName)}
        onMouseLeave={onMouseLeave}
        onMouseEnter={onMouseEnter}
        xType="ordinal"
        yDomain={[0, 1]}
      >
        {children}
        {axes.concat(lines).concat(labelSeries)}
        {brushing &&
          domains.map(d => {
            const trigger = (row: any) => {
              this.setState({
                brushFilters: {
                  ...brushFilters,
                  [d.name]: row ? {min: row.bottom, max: row.top} : null
                }
              });
            };
            return (
              <Highlight
                key={d.name}
                drag
                highlightX={d.name}
                onBrushEnd={trigger}
                onDragEnd={trigger}
                highlightWidth={
                  (width - marginLeft - marginRight) / domains.length
                }
                enableX={false}
              />
            );
          })}
      </XYPlot>
    );
  }
}

export default ParallelCoordinates;
