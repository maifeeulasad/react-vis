import React from 'react';
import PropTypes from 'prop-types';
import {pie as pieBuilder} from 'd3-shape';

import {AnimationPropType} from 'animation';
import ArcSeries from 'plot/series/arc-series';
import LabelSeries from 'plot/series/label-series';
import XYPlot from 'plot/xy-plot';
import {DISCRETE_COLOR_RANGE} from 'theme';
import {MarginPropType, getRadialLayoutMargin} from 'utils/chart-utils';
import {getRadialDomain} from 'utils/series-utils';
import {getCombinedClassName} from 'utils/styling-utils';

const predefinedClassName = 'rv-radial-chart';

const DEFAULT_RADIUS_MARGIN = 15;

export interface RadialDatum {
  angle?: number;
  angle0?: number;
  className?: string;
  label?: string;
  radius?: number;
  radius0?: number;
  style?: any;
  innerRadius?: number;
  subLabel?: string;
  color?: string | number;
}

export interface RadialProps {
  animation?: any;
  className?: string;
  children?: React.ReactNode;
  colorType?: string;
  colorRange?: string[];
  data: RadialDatum[];
  getAngle?: (d: RadialDatum) => number;
  getAngle0?: (d: RadialDatum) => number;
  padAngle?: number | ((d: RadialDatum) => number);
  getRadius?: (d: RadialDatum) => number;
  getRadius0?: (d: RadialDatum) => number;
  getLabel?: (d: RadialDatum) => string | undefined;
  getSubLabel?: (d: RadialDatum) => string | undefined;
  height: number;
  labelsAboveChildren?: boolean;
  labelsStyle?: React.CSSProperties;
  labelsRadiusMultiplier?: number;
  margin?: any;
  onMouseLeave?: (e?: any) => void;
  onMouseEnter?: (e?: any) => void;
  radius?: number;
  innerRadius?: number;
  showLabels?: boolean;
  style?: any;
  width: number;
  hideRootNode?: boolean;
}

/**
 * Create the list of wedges to render.
 */
function getWedgesToRender({data, getAngle}: {data: RadialDatum[]; getAngle: (d: RadialDatum) => number}) {
  const pie = pieBuilder()
    .sort(null)
    .value(getAngle as any);
  const pieData = pie(data as any).reverse();
  return pieData.map((row: any, index: number) => {
    return {
      ...row.data,
      angle0: row.startAngle,
      angle: row.endAngle,
      radius0: row.data.innerRadius || 0,
      radius: row.data.radius || 1,
      color: row.data.color || index
    } as RadialDatum & {angle0: number; angle: number; radius0: number; radius: number; color: string | number};
  });
}

function generateLabels(mappedData: Array<RadialDatum & {angle: number; angle0: number; radius: number}>, accessors: {getLabel?: (d: any) => string; getSubLabel?: (d: any) => string}, labelsRadiusMultiplier = 1.1) {
  const {getLabel, getSubLabel} = accessors;
  return mappedData.reduce((res: any[], row) => {
    const {angle, angle0, radius} = row;
    const centeredAngle = (angle + angle0) / 2;

    // unfortunate, but true fact: d3 starts its radians at 12 oclock rather than 3
    // and move clockwise rather than counter clockwise. why why why!
    const updatedAngle = -1 * centeredAngle + Math.PI / 2;
    const newLabels: any[] = [];
    if (getLabel && getLabel(row)) {
      newLabels.push({
        angle: updatedAngle,
        radius: radius * labelsRadiusMultiplier,
        label: getLabel(row)
      });
    }

    if (getSubLabel && getSubLabel(row)) {
      newLabels.push({
        angle: updatedAngle,
        radius: radius * labelsRadiusMultiplier,
        label: getSubLabel(row),
        style: {fontSize: 10},
        yOffset: 12
      });
    }
    return res.concat(newLabels);
  }, [] as any[]);
}

/**
 * Get the max radius so the chart can extend to the margin.
 */
function getMaxRadius(width: number, height: number) {
  return Math.min(width, height) / 2 - DEFAULT_RADIUS_MARGIN;
}

function RadialChart(props: RadialProps) {
  const {
    animation,
    className,
    children,
    colorType,
    data,
    getAngle = (d => (d as any).angle),
    getLabel = (d => (d as any).label),
    getSubLabel = (d => (d as any).subLabel),
    height,
    innerRadius,
    labelsAboveChildren,
    labelsRadiusMultiplier = 1.1,
    labelsStyle,
    margin,
    onMouseLeave,
    onMouseEnter,
    radius,
    showLabels,
    style,
    width
  } = props;

  const mappedData = getWedgesToRender({
    data,
    getAngle
  });
  const radialDomain = getRadialDomain(mappedData as any);
  const arcProps: any = {
    colorType,
    ...props,
    animation,
    radiusDomain: [0, radialDomain],
    data: mappedData,
    radiusNoFallBack: true,
    style,
    arcClassName: 'rv-radial-chart__series--pie__slice'
  };
  if (radius) {
    arcProps.radiusDomain = [0, 1];
    arcProps.radiusRange = [innerRadius || 0, radius];
    arcProps.radiusType = 'linear';
  }
  const maxRadius = radius ? radius : getMaxRadius(width, height);
  const defaultMargin = getRadialLayoutMargin(width, height, maxRadius);

  const labels = generateLabels(
    mappedData as any,
    {
      getLabel,
      getSubLabel
    },
    labelsRadiusMultiplier
  );
  return (
    <XYPlot
      height={height}
      width={width}
      margin={{
        ...defaultMargin,
        ...margin
      }}
      className={getCombinedClassName(className, predefinedClassName)}
      onMouseLeave={onMouseLeave}
      onMouseEnter={onMouseEnter}
      xDomain={[-radialDomain, radialDomain]}
      yDomain={[-radialDomain, radialDomain]}
    >
      <ArcSeries {...arcProps} getAngle={(d: any) => d.angle} />
      {showLabels && !labelsAboveChildren && (
        <LabelSeries data={labels} style={labelsStyle} />
      )}
      {children}
      {showLabels && labelsAboveChildren && (
        <LabelSeries data={labels} style={labelsStyle} />
      )}
    </XYPlot>
  );
}

RadialChart.displayName = 'RadialChart';
RadialChart.propTypes = {
  animation: AnimationPropType,
  className: PropTypes.string,
  colorType: PropTypes.string,
  data: PropTypes.arrayOf(
    PropTypes.shape({
      angle: PropTypes.number,
      className: PropTypes.string,
      label: PropTypes.string,
      radius: PropTypes.number,
      style: PropTypes.object
    })
  ).isRequired,
  getAngle: PropTypes.func,
  getAngle0: PropTypes.func,
  padAngle: PropTypes.oneOfType([PropTypes.func, PropTypes.number]),
  getRadius: PropTypes.func,
  getRadius0: PropTypes.func,
  getLabel: PropTypes.func,
  height: PropTypes.number.isRequired,
  labelsAboveChildren: PropTypes.bool,
  labelsStyle: PropTypes.object,
  margin: MarginPropType,
  onValueClick: PropTypes.func,
  onValueMouseOver: PropTypes.func,
  onValueMouseOut: PropTypes.func,
  showLabels: PropTypes.bool,
  style: PropTypes.object,
  subLabel: PropTypes.func,
  width: PropTypes.number.isRequired
};
RadialChart.defaultProps = {
  className: '',
  colorType: 'category',
  colorRange: DISCRETE_COLOR_RANGE,
  padAngle: 0,
  getAngle: (d: RadialDatum) => d.angle,
  getAngle0: (d: RadialDatum) => d.angle0,
  getRadius: (d: RadialDatum) => d.radius,
  getRadius0: (d: RadialDatum) => d.radius0,
  getLabel: (d: RadialDatum) => d.label,
  getSubLabel: (d: RadialDatum) => d.subLabel
};

export default RadialChart;
