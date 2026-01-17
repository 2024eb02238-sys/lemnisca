import { useState } from 'react'
import { CheckCircle, AlertTriangle, XCircle, Eye, EyeOff } from 'lucide-react'

export default function QualityPanel({ quality, ignoredIssues, onIgnoreChange }) {
  const [confirmIgnore, setConfirmIgnore] = useState(null) // index of issue to confirm
  
  const overallScore = quality?.overall?.score || 0
  const flags = quality?.overall?.flags || []
  const columnIssues = quality?.overall?.column_issues || []
  const variables = quality?.variables || []

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green-600'
    if (score >= 60) return 'text-amber-600'
    return 'text-red-600'
  }

  const getScoreIcon = (score) => {
    if (score >= 80) return CheckCircle
    if (score >= 60) return AlertTriangle
    return XCircle
  }

  const handleIgnore = (index) => {
    setConfirmIgnore(index)
  }

  const confirmIgnoreIssue = () => {
    if (confirmIgnore !== null) {
      onIgnoreChange(prev => new Set([...prev, confirmIgnore]))
      setConfirmIgnore(null)
    }
  }

  const restoreIssue = (index) => {
    onIgnoreChange(prev => {
      const newSet = new Set(prev)
      newSet.delete(index)
      return newSet
    })
  }

  const ScoreIcon = getScoreIcon(overallScore)

  return (
    <div className="space-y-6">
      {/* Overall Score - always shows original score */}
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-full bg-gray-50 ${getScoreColor(overallScore)}`}>
          <ScoreIcon className="w-6 h-6" />
        </div>
        <div>
          <p className="text-sm text-gray-500">Overall Quality Score</p>
          <div className="flex items-center gap-2">
            <p className={`text-3xl font-semibold ${getScoreColor(overallScore)}`}>
              {overallScore.toFixed(0)}%
            </p>
            {ignoredIssues.size > 0 && (
              <span className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded-full">
                {ignoredIssues.size} ignored
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Column Issues with Details */}
      {columnIssues.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-medium">Quality Issues</h4>
          
          {/* Active Issues */}
          {columnIssues.map((issueGroup, i) => {
            const isIgnored = ignoredIssues.has(i)
            
            if (isIgnored) {
              // Show collapsed ignored issue
              return (
                <div key={i} className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-2 flex items-center justify-between opacity-60">
                  <div className="flex items-center gap-2">
                    <EyeOff className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-500 line-through">{issueGroup.issue}</span>
                    <span className="text-xs text-gray-400">({issueGroup.columns.length} columns)</span>
                  </div>
                  <button
                    onClick={() => restoreIssue(i)}
                    className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                  >
                    Restore
                  </button>
                </div>
              )
            }
            
            return (
              <div key={i} className={`rounded-lg border overflow-hidden ${
                issueGroup.type === 'critical' ? 'border-red-200 bg-red-50' :
                issueGroup.type === 'warning' ? 'border-amber-200 bg-amber-50' :
                'border-gray-200 bg-gray-50'
              }`}>
                <div className={`px-4 py-2 flex items-center gap-2 ${
                  issueGroup.type === 'critical' ? 'bg-red-100' :
                  issueGroup.type === 'warning' ? 'bg-amber-100' :
                  'bg-gray-100'
                }`}>
                  <AlertTriangle className={`w-4 h-4 ${
                    issueGroup.type === 'critical' ? 'text-red-600' :
                    issueGroup.type === 'warning' ? 'text-amber-600' :
                    'text-gray-500'
                  }`} />
                  <span className={`text-sm font-medium flex-1 ${
                    issueGroup.type === 'critical' ? 'text-red-800' :
                    issueGroup.type === 'warning' ? 'text-amber-800' :
                    'text-gray-700'
                  }`}>
                    {issueGroup.issue}
                  </span>
                  <button
                    onClick={() => handleIgnore(i)}
                    className="text-xs px-2 py-1 rounded-full bg-white border border-gray-300 text-gray-600 hover:bg-gray-50 transition-colors"
                  >
                    Ignore
                  </button>
                </div>
                <div className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    {issueGroup.columns.map((col, j) => (
                      <div key={j} className="inline-flex items-center gap-1.5 px-2 py-1 bg-white rounded border border-gray-200">
                        <span className="font-mono text-sm text-gray-900">{col.column}</span>
                        {col.missing_pct !== undefined && (
                          <span className="text-xs text-gray-500">({col.missing_pct}%)</span>
                        )}
                        {col.constant_value !== undefined && col.constant_value !== null && (
                          <span className="text-xs text-gray-500">(={col.constant_value})</span>
                        )}
                        {col.zero_pct !== undefined && (
                          <span className="text-xs text-gray-500">({col.zero_pct}% zeros)</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* No issues message */}
      {columnIssues.length === 0 && flags.length === 0 && (
        <div className="flex items-center gap-3 p-4 bg-green-50 rounded-lg">
          <CheckCircle className="w-5 h-5 text-green-600" />
          <div>
            <p className="text-sm font-medium text-green-800">No Quality Issues</p>
            <p className="text-xs text-green-600">All data quality checks passed</p>
          </div>
        </div>
      )}
      
      {/* All ignored message */}
      {columnIssues.length > 0 && columnIssues.every((_, i) => ignoredIssues.has(i)) && (
        <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-lg">
          <Eye className="w-5 h-5 text-blue-600" />
          <div>
            <p className="text-sm font-medium text-blue-800">All Issues Acknowledged</p>
            <p className="text-xs text-blue-600">You've marked all {ignoredIssues.size} issues as expected</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Completeness */}
        <div>
          <h4 className="text-sm font-medium mb-3">Data Completeness</h4>
          <div className="space-y-2">
            {variables.slice(0, 8).map((v) => {
              const completeness = 100 - (v.missing_pct || 0)
              return (
                <div key={v.variable} className="flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-600 truncate">{v.variable}</p>
                  </div>
                  <div className="w-24 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full ${
                        completeness >= 95 ? 'bg-green-500' : 
                        completeness >= 80 ? 'bg-amber-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${completeness}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-500 w-12 text-right">
                    {completeness.toFixed(0)}%
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Signal Density */}
        <div>
          <h4 className="text-sm font-medium mb-3">Signal Classification</h4>
          <div className="space-y-2">
            {variables.slice(0, 8).map((v) => {
              const density = v.density?.type || 'unknown'
              const densityColors = {
                continuous: 'bg-green-100 text-green-700',
                intermittent: 'bg-amber-100 text-amber-700',
                sparse: 'bg-red-100 text-red-700',
                offline: 'bg-gray-100 text-gray-600',
                empty: 'bg-gray-100 text-gray-500',
                unknown: 'bg-gray-100 text-gray-500'
              }
              return (
                <div key={v.variable} className="flex items-center justify-between">
                  <span className="text-xs text-gray-600 truncate max-w-[150px]">{v.variable}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${densityColors[density]}`}>
                    {density}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Sampling Info */}
      {variables[0]?.sampling?.available && (
        <div>
          <h4 className="text-sm font-medium mb-3">Sampling Statistics</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500">Mean Interval</p>
              <p className="text-sm font-medium">
                {variables[0].sampling.mean_interval?.toFixed(3)}
              </p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500">Std Interval</p>
              <p className="text-sm font-medium">
                {variables[0].sampling.std_interval?.toFixed(3)}
              </p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500">Regularity</p>
              <p className={`text-sm font-medium ${
                variables[0].sampling.regularity_score > 0.7 ? 'text-green-600' : 'text-amber-600'
              }`}>
                {(variables[0].sampling.regularity_score * 100)?.toFixed(0)}%
              </p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500">Status</p>
              <p className={`text-sm font-medium ${
                variables[0].sampling.is_regular ? 'text-green-600' : 'text-amber-600'
              }`}>
                {variables[0].sampling.is_regular ? 'Regular' : 'Irregular'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmIgnore !== null && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setConfirmIgnore(null)}>
          <div className="bg-white rounded-xl p-6 max-w-md mx-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                <EyeOff className="w-5 h-5 text-gray-600" />
              </div>
              <h3 className="font-semibold text-gray-900">Ignore this issue?</h3>
            </div>
            <p className="text-sm text-gray-600 mb-2">
              You're about to ignore: <span className="font-medium">{columnIssues[confirmIgnore]?.issue}</span>
            </p>
            <p className="text-sm text-gray-500 mb-6">
              This acknowledges the issue as expected. The quality score will remain unchanged.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmIgnore(null)}
                className="flex-1 py-2 px-4 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={confirmIgnoreIssue}
                className="flex-1 py-2 px-4 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors text-sm font-medium"
              >
                Yes, Ignore
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
