package ratio_setting

import (
	"math"
	"strings"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/types"
)

// ParseGroupModelRatios 区分显式零与 null，避免错误配置导致免费调用。
func ParseGroupModelRatios(raw string, user bool) (map[string]map[string]float64, error) {
	var input map[string]map[string]*float64
	invalid := common.NewMessage("Invalid parameters")
	if common.UnmarshalJsonStr(raw, &input) != nil || input == nil {
		return nil, invalid
	}
	result := make(map[string]map[string]float64, len(input))
	for group, models := range input {
		if group == "" || strings.TrimSpace(group) != group || (!user && group == "*") || models == nil {
			return nil, invalid
		}
		result[group] = make(map[string]float64, len(models))
		for name, value := range models {
			if name == "" || strings.TrimSpace(name) != name || value == nil || *value < 0 || math.IsNaN(*value) || math.IsInf(*value, 0) {
				return nil, invalid
			}
			result[group][name] = *value
		}
	}
	return result, nil
}

// GroupModelRatio 按层级覆盖，每层先查请求模型原名，再查通配符。未命中沿用原分组逻辑。
func GroupModelRatio(user map[string]map[string]float64, group, model string) (float64, bool) {
	global, _ := groupRatioSetting.GroupModelRatio.Get(group)
	for _, rules := range []map[string]float64{user[group], user["*"], global} {
		if v, ok := rules[model]; ok {
			return v, true
		}
		if v, ok := rules["*"]; ok {
			return v, true
		}
	}
	return 0, false
}

// ResolveGroupRatio 为预扣与结算提供同一优先级和覆盖来源。
func ResolveGroupRatio(user map[string]map[string]float64, userGroup, group, model string) types.GroupRatioInfo {
	ratio, override := GroupModelRatio(user, group, model)
	if !override {
		var special bool
		ratio, special = GetGroupGroupRatio(userGroup, group)
		if !special {
			return types.GroupRatioInfo{GroupRatio: GetGroupRatio(group), GroupSpecialRatio: -1}
		}
	}
	return types.GroupRatioInfo{GroupRatio: ratio, GroupSpecialRatio: ratio, HasSpecialRatio: true, HasModelOverride: override}
}
